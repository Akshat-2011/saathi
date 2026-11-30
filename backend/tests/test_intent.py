import pytest

from app.intent import detect_intent, is_no, is_yes, normalize
from conftest import load

FAMILY = load("shared/demo-family.json")
INTENTS = load("shared/intents.json")
CASES = load("shared/test-cases/intents.json")


def test_fixture_size():
    assert len(CASES) >= 30


@pytest.mark.parametrize("c", CASES, ids=[f'{c["text"]}->{c["intent"]}' for c in CASES])
def test_parity(c):
    r = detect_intent(c["text"], FAMILY, INTENTS)
    assert r["intent"] == c["intent"]
    for k, v in (c.get("slots") or {}).items():
        assert r["slots"].get(k) == v, k
    if "missing" in c:
        assert r["missing"] == c["missing"]
    if c["intent"] is None:
        assert r["confidence"] == 0


def test_photo_beats_call():
    assert detect_intent("priya ko photo bhejo", FAMILY, INTENTS)["intent"] == "whatsapp_photo"


def test_help_uses_helper_contact():
    r = detect_intent("madad", FAMILY, INTENTS)
    assert r["slots"]["contact_id"] == FAMILY["helper_contact_id"]
    assert r["slots"]["contact_name"] == "राहुल (बेटा)"
    assert r["missing"] == []


def test_ties_go_to_earlier_intent():
    doc = {"threshold": 1, "fillers": [], "intents": [
        {"id": "a", "recipe": None, "requires": [], "keywords": {"foo": 2}},
        {"id": "b", "recipe": None, "requires": [], "keywords": {"foo": 2}}]}
    assert detect_intent("foo", {}, doc)["intent"] == "a"


def test_tie_prefers_satisfied_required_slots():
    doc = {"threshold": 1, "fillers": [], "intents": [
        {"id": "a", "recipe": None, "requires": ["contact"], "keywords": {"foo": 2}},
        {"id": "b", "recipe": None, "requires": [], "keywords": {"foo": 2}}]}
    assert detect_intent("foo", {}, doc)["intent"] == "b"


def test_wildcard_and_block():
    assert detect_intent("आवाज़ कम करो", FAMILY, INTENTS)["intent"] != "volume_up"
    assert detect_intent("torch jala do", FAMILY, INTENTS)["intent"] == "torch_on"


def test_normalize_folds():
    assert normalize("हां") == "हाँ"
    assert normalize("  Torch!!  ") == "torch"


def test_yes_no():
    assert is_yes("haan ji") and not is_yes("haan nahi")
    for y in ["हन", "हांजी", "हम्म", "जी हाँ", "हाँ कर दो", "बिल्कुल", "haanji", "acha theek hai"]:
        assert is_yes(y), y
    for x in ["प्रिया को फ़ोन कर दो", "मंदिर चलो", "torch jala do"]:
        assert not is_yes(x), x
    for n in ["नहीं मत करो", "na karo", "mat karo"]:
        assert is_no(n) and not is_yes(n), n
    assert is_no("नहीं") and not is_no("हाँ")
