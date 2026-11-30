"""Optional Claude fallback for intent detection.

Only used when the rules return no intent and ANTHROPIC_API_KEY is set. Claude picks an
intent id (enum, or null) and optional contact/place ids (enums from demo-family). It never
produces steps. Any failure returns None so the caller keeps the rules result.
SDK usage per the claude-api skill: Messages API, tool with strict input schema, forced
tool_choice (accepted on Claude Haiku 5.5; it skips thinking, so no `thinking` param is sent).
Models that reject forced tool_choice (e.g. Opus 5.5, Sonnet 5.5) would 400 and fall back to rules.
"""
import logging

from . import config
from .intent import contact_slots, place_slots

log = logging.getLogger("saathi.llm")
TIMEOUT_S = 4.0
TOOL_NAME = "pick_intent"


_cached = None  # (api_key, client): one lazily created client, rebuilt only if the key changes


def _client():
    global _cached
    key = config.anthropic_key()
    if _cached is None or _cached[0] != key:
        import anthropic
        _cached = (key, anthropic.Anthropic(api_key=key, timeout=TIMEOUT_S, max_retries=0))
    return _cached[1]


def _tool(family: dict, intents: dict) -> dict:
    ids = [i["id"] for i in intents["intents"]]
    return {
        "name": TOOL_NAME,
        "description": "Pick which known phone-helper intent the user's words mean, or null if none clearly fits.",
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "intent": {"type": ["string", "null"], "enum": ids + [None]},
                "contact_id": {"type": ["string", "null"], "enum": [c["id"] for c in family.get("contacts", [])] + [None]},
                "place_id": {"type": ["string", "null"], "enum": [p["id"] for p in family.get("places", [])] + [None]},
            },
            "required": ["intent", "contact_id", "place_id"],
            "additionalProperties": False,
        },
    }


def _meaning(it: dict) -> str:
    """One line on what an intent means: its `about`, else its recipe's English title."""
    if it.get("about"):
        return it["about"]
    if it.get("recipe"):
        try:
            return config.recipe(it["recipe"])["title"]["en"]
        except Exception:  # noqa: BLE001 - a missing title only makes the prompt shorter
            pass
    return it["id"].replace("_", " ")


def classify(text: str, family: dict, intents: dict) -> dict | None:
    try:
        contacts = "; ".join(f'{c["id"]} = {c["name"]}' for c in family.get("contacts", []))
        places = "; ".join(f'{p["id"]} = {p["name"]}' for p in family.get("places", []))
        meanings = "; ".join(f'{i["id"]} = {_meaning(i)}' for i in intents["intents"])
        system = (
            "You map one short utterance from an elderly Hindi/Hinglish speaker to a known intent id. "
            "If they describe a problem (something not working), pick the matching complaint intent, "
            "not a fix: the app checks the phone itself to find the cause. "
            f"Intents: {meanings}. "
            f"Call the {TOOL_NAME} tool exactly once. Use intent null when nothing clearly fits. "
            "Set contact_id / place_id only if the speaker named that person or place, else null. "
            f"Contacts: {contacts}. Places: {places}. Never invent ids."
        )
        resp = _client().messages.create(
            model=config.model(),
            max_tokens=256,
            system=system,
            tools=[_tool(family, intents)],
            tool_choice={"type": "tool", "name": TOOL_NAME},
            messages=[{"role": "user", "content": text}],
        )
        block = next((b for b in resp.content if getattr(b, "type", None) == "tool_use" and b.name == TOOL_NAME), None)
        if block is None:
            return None
        data = block.input or {}
        intent = data.get("intent")
        if intent not in {i["id"] for i in intents["intents"]}:
            return None
        contact = next((c for c in family.get("contacts", []) if c["id"] == data.get("contact_id")), None)
        place = next((p for p in family.get("places", []) if p["id"] == data.get("place_id")), None)
        return {"intent": intent, "slots": {**contact_slots(contact), **place_slots(place)}}
    except Exception as e:  # noqa: BLE001 - any failure falls back to rules
        log.warning("claude fallback failed: %s", type(e).__name__)
        return None
