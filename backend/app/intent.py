"""Python port of web/js/intent.js. Must stay behaviourally identical; pinned by
shared/test-cases/intents.json (see tests/test_intent.py)."""
import re
import unicodedata

_ZW = re.compile("[​-‍]")


def _strip_nukta(s: str) -> str:
    return unicodedata.normalize("NFC", unicodedata.normalize("NFD", s).replace("़", ""))


def _normalize1(w: str) -> str:
    s = _strip_nukta(str(w)).lower()
    return "".join(ch for ch in s if unicodedata.category(ch)[0] in "LMN")


# Spellings of "not" that speech engines and people use; one form each per script.
_NEG = {"nahin": "nahi", "nhi": "nahi", "nahee": "nahi", "nai": "nahi", "नही": "नहीं"}


def normalize(text, fillers=()) -> str:
    s = _strip_nukta("" if text is None else str(text)).lower()
    s = _ZW.sub("", s)
    s = "".join(ch if (unicodedata.category(ch)[0] in "LMN" or ch.isspace()) else " " for ch in s)
    drop = {_normalize1(f) for f in fillers}
    out = []
    for w in s.split():
        if w == "हां":
            w = "हाँ"
        w = _NEG.get(w, w)
        if _normalize1(w) not in drop:
            out.append(w)
    return " ".join(out)


def _fold(s: str) -> str:
    return s.replace("ँ", "ं").replace("ॉ", "ा").replace("ऑ", "आ")


def _norm(s, fillers=()) -> str:
    return _fold(normalize(s, fillers))


def _norm_kw(k: str) -> str:
    return "*".join(_norm(x) for x in k.split("*"))


def _has_phrase(text: str, phrase: str) -> bool:
    pat = r"\S*".join(re.escape(p) for p in phrase.split("*"))
    return re.search(r"(?:^|\s)" + pat + r"(?=\s|\Z)", text) is not None


def _find_alias(text, entries):
    best = None
    for e in entries or []:
        for a in e.get("aliases", []):
            alias = _norm(a)
            if alias and _has_phrase(text, alias) and (best is None or len(alias) > best[1]):
                best = (e, len(alias))
    return best[0] if best else None


def contact_slots(c) -> dict:
    if not c:
        return {}
    return {"contact_id": c["id"], "contact_name": c["name"], "contact_spoken": c.get("spoken_name") or c["name"]}


def place_slots(p) -> dict:
    return {"place_id": p["id"], "place_name": p["name"], "place_address": p.get("address")} if p else {}


def helper_slots(family) -> dict:
    family = family or {}
    return contact_slots(next((c for c in family.get("contacts", []) if c["id"] == family.get("helper_contact_id")), None))


def detect_intent(text, family, intents) -> dict:
    t = _norm(text, intents.get("fillers", []))
    none = {"intent": None, "slots": {}, "confidence": 0, "missing": []}
    if not t:
        return none
    family = family or {}
    contact = _find_alias(t, family.get("contacts"))
    place = _find_alias(t, family.get("places"))
    found = {"contact": bool(contact), "place": bool(place)}

    best = None
    for it in intents["intents"]:
        kws: dict[str, float] = {}
        for kw, w in it["keywords"].items():
            k = _norm_kw(kw)
            kws[k] = max(kws.get(k, 0), w)
        if any(_has_phrase(t, _norm_kw(b)) for b in it.get("block", [])):
            continue
        score = sum(w for k, w in kws.items() if _has_phrase(t, k))
        if score > 0:
            for slot, bonus in (it.get("slot_bonus") or {}).items():
                if found.get(slot):
                    score += bonus
        if score < intents["threshold"]:
            continue
        satisfied = all(found.get(r) for r in it.get("requires", []))
        if best is None or score > best["score"] or (score == best["score"] and satisfied and not best["satisfied"]):
            best = {"it": it, "score": score, "satisfied": satisfied}
    if best is None:
        return none

    it, score = best["it"], best["score"]
    req = it.get("requires", [])
    slots: dict = {}
    if "contact" in req:
        slots.update(contact_slots(contact))
    if "place" in req:
        slots.update(place_slots(place))
    if it.get("slots_from") == "helper":
        slots = helper_slots(family)
    missing = [r for r in req if not found.get(r)]
    return {"intent": it["id"], "slots": slots, "confidence": min(1, score / 6), "missing": missing}


_YES = ["हाँ", "हां", "हा", "हान", "हन", "हांजी", "हाँजी", "हम्म", "ओके", "यस", "haan", "han", "ha", "haa", "haanji", "hanji", "hmm", "ji", "जी", "yes", "yeah", "yep", "ok", "okay", "ठीक", "theek", "thik", "सही", "sahi", "बिल्कुल", "bilkul", "अच्छा", "acha", "accha"]
_NO = ["नहीं", "नही", "nahi", "nahin", "na", "ना", "no", "nope", "mat", "मत"]
_YES_SET = {_norm(w) for w in _YES}
_NO_SET = {_norm(w) for w in _NO}


def _tokens(s) -> list[str]:
    return _norm(s).split()


def is_no(text) -> bool:
    return any(w in _NO_SET for w in _tokens(text))


def is_yes(text) -> bool:
    tk = _tokens(text)
    return any(w in _YES_SET for w in tk) and not any(w in _NO_SET for w in tk)
