"""Optional Claude fallback for intent detection.

Only used when the rules return no intent and ANTHROPIC_API_KEY is set. Claude picks an
intent id (enum, or null) and optional contact/place ids (enums from demo-family). It never
produces steps. Any failure returns None so the caller keeps the rules result.
SDK usage per the claude-api skill: Messages API, tool with strict input schema,
tool_choice auto (forced tool_choice 400s on some current models), thinking disabled for latency.
"""
import logging

from . import config
from .intent import contact_slots, place_slots

log = logging.getLogger("saathi.llm")
TIMEOUT_S = 4.0
TOOL_NAME = "pick_intent"


def _client():
    import anthropic
    return anthropic.Anthropic(api_key=config.anthropic_key(), timeout=TIMEOUT_S, max_retries=0)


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


def classify(text: str, family: dict, intents: dict) -> dict | None:
    try:
        contacts = "; ".join(f'{c["id"]} = {c["name"]}' for c in family.get("contacts", []))
        places = "; ".join(f'{p["id"]} = {p["name"]}' for p in family.get("places", []))
        system = (
            "You map one short utterance from an elderly Hindi/Hinglish speaker to a known intent id. "
            f"Call the {TOOL_NAME} tool exactly once. Use intent null when nothing clearly fits. "
            "Set contact_id / place_id only if the speaker named that person or place, else null. "
            f"Contacts: {contacts}. Places: {places}. Never invent ids."
        )
        resp = _client().messages.create(
            model=config.model(),
            max_tokens=256,
            system=system,
            thinking={"type": "disabled"},
            tools=[_tool(family, intents)],
            tool_choice={"type": "auto"},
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
