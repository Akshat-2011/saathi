import base64
import json
from types import SimpleNamespace

import httpx
import pytest
from fastapi.testclient import TestClient

from app import llm, sarvam
from app.main import create_app


@pytest.fixture
def client():
    return TestClient(create_app())


def test_health(client):
    assert client.get("/api/health").json() == {"ok": True}


def test_info_without_keys(client):
    assert client.get("/api/info").json() == {"sarvam": False, "claude": False, "model": None, "version": "0.1.0"}


def test_info_with_keys(client, monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "x")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "y")
    j = client.get("/api/info").json()
    assert j["sarvam"] and j["claude"] and j["model"] == "claude-haiku-5-5"


def test_stt_tts_503_without_key(client):
    r = client.post("/api/stt", files={"audio": ("a.wav", b"123", "audio/wav")}, data={"lang": "hi"})
    assert r.status_code == 503 and r.json() == {"error": "key not set"}
    r = client.post("/api/tts", json={"text": "नमस्ते", "lang": "hi", "pace": 0.85})
    assert r.status_code == 503 and r.json() == {"error": "key not set"}


def test_help(client):
    assert client.post("/api/help", json={"reason": "demo"}).json() == {"sent": False, "demo": True}


def test_intent_rules_no_claude_without_key(client, monkeypatch):
    def boom(*a, **k):
        raise AssertionError("claude called")
    monkeypatch.setattr(llm, "classify", boom)
    r = client.post("/api/intent", json={"text": "torch jala do", "lang": "hi"}).json()
    assert r["intent"] == "torch_on" and r["source"] == "rules"
    r = client.post("/api/intent", json={"text": "blah blah", "lang": "hi"}).json()
    assert r["intent"] is None and r["source"] == "rules"


def test_intent_redacts_before_use(client, monkeypatch):
    seen = {}
    monkeypatch.setenv("ANTHROPIC_API_KEY", "k")

    def fake(text, family, intents):
        seen["text"] = text
        return None
    monkeypatch.setattr(llm, "classify", fake)
    client.post("/api/intent", json={"text": "kuch 9876543210 xyz", "lang": "hi"})
    assert "9876543210" not in seen["text"] and "[फ़ोन]" in seen["text"]


def test_intent_claude_fallback(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "k")
    monkeypatch.setattr(llm, "classify", lambda t, f, i: {"intent": "torch_on", "slots": {}})
    r = client.post("/api/intent", json={"text": "kuch aur bolo", "lang": "hi"}).json()
    assert r["intent"] == "torch_on" and r["source"] == "claude"


def test_intent_claude_error_falls_back(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "k")

    def boom(*a):
        raise RuntimeError("x")
    monkeypatch.setattr(llm, "classify", boom)
    r = client.post("/api/intent", json={"text": "kuch aur bolo", "lang": "hi"}).json()
    assert r["intent"] is None and r["source"] == "rules"


def test_static_mounts(client):
    assert client.get("/shared/intents.json").status_code == 200
    assert client.get("/api/nope").status_code == 404


# ---- llm.classify with a mocked Anthropic client ----

def _fake_client(block_input=None, raises=None):
    calls = {}

    def create(**kw):
        calls.update(kw)
        if raises:
            raise raises
        blocks = [] if block_input is None else [SimpleNamespace(type="tool_use", name="pick_intent", input=block_input)]
        return SimpleNamespace(content=blocks)
    return SimpleNamespace(messages=SimpleNamespace(create=create)), calls


FAM = {"contacts": [{"id": "rahul", "name": "R", "spoken_name": "R b"}], "places": [{"id": "mandir", "name": "M", "address": "A"}], "helper_contact_id": "rahul"}
INT = {"intents": [{"id": "torch_on", "requires": []}, {"id": "call_family", "requires": ["contact"]}]}


def test_llm_tool_schema_and_result(monkeypatch):
    fc, calls = _fake_client({"intent": "call_family", "contact_id": "rahul"})
    monkeypatch.setattr(llm, "_client", lambda: fc)
    out = llm.classify("bete ko bulao", FAM, INT)
    assert out["intent"] == "call_family" and out["slots"]["contact_id"] == "rahul"
    assert out["slots"]["contact_name"] == "R"
    tool = calls["tools"][0]
    props = tool["input_schema"]["properties"]
    assert props["intent"]["enum"] == ["torch_on", "call_family", None]
    assert props["contact_id"]["enum"] == ["rahul", None]
    assert props["place_id"]["enum"] == ["mandir", None]
    assert tool["strict"] is True and tool["input_schema"]["additionalProperties"] is False
    assert calls["model"] == "claude-haiku-5-5"
    assert calls["tool_choice"] == {"type": "tool", "name": "pick_intent"}
    assert "thinking" not in calls


def test_llm_null_and_unknown(monkeypatch):
    fc, _ = _fake_client({"intent": None})
    monkeypatch.setattr(llm, "_client", lambda: fc)
    assert llm.classify("x", FAM, INT) is None
    fc, _ = _fake_client({"intent": "hack"})
    monkeypatch.setattr(llm, "_client", lambda: fc)
    assert llm.classify("x", FAM, INT) is None


def test_llm_exception_returns_none(monkeypatch):
    fc, _ = _fake_client(raises=RuntimeError("boom"))
    monkeypatch.setattr(llm, "_client", lambda: fc)
    assert llm.classify("x", FAM, INT) is None


# ---- sarvam with mocked httpx ----

def _patch_httpx(monkeypatch, handler):
    real = httpx.Client
    monkeypatch.setattr(sarvam.httpx, "Client", lambda **kw: real(transport=httpx.MockTransport(handler), **kw))


def test_sarvam_stt(monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "sk")
    seen = {}

    def handler(req):
        seen["url"] = str(req.url)
        seen["key"] = req.headers["api-subscription-key"]
        seen["body"] = req.content
        return httpx.Response(200, json={"transcript": "टॉर्च जलाओ"})
    _patch_httpx(monkeypatch, handler)
    assert sarvam.transcribe(b"abc", "a.wav", "audio/wav", "hi") == "टॉर्च जलाओ"
    assert seen["url"] == sarvam.STT_URL and seen["key"] == "sk"
    assert b"hi-IN" in seen["body"] and b"transcribe" in seen["body"] and sarvam.STT_MODEL.encode() in seen["body"]


def test_sarvam_tts(monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "sk")
    seen = {}

    def handler(req):
        seen.update(json.loads(req.content))
        return httpx.Response(200, json={"audios": [base64.b64encode(b"RIFF").decode()]})
    _patch_httpx(monkeypatch, handler)
    out = sarvam.synthesize("नमस्ते", "hi", 0.85)
    assert out == {"audio_base64": base64.b64encode(b"RIFF").decode(), "mime": "audio/wav"}
    assert seen["language_code"] == "hi-IN" and seen["model"] == sarvam.TTS_MODEL and seen["pace"] == 0.85


def test_api_stt_tts_with_mocked_sarvam(client, monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "sk")
    monkeypatch.setattr(sarvam, "transcribe", lambda *a: "हेलो")
    monkeypatch.setattr(sarvam, "synthesize", lambda *a: {"audio_base64": "QQ==", "mime": "audio/wav"})
    r = client.post("/api/stt", files={"audio": ("a.wav", b"1", "audio/wav")}, data={"lang": "hi"})
    assert r.json() == {"text": "हेलो"}
    assert client.post("/api/tts", json={"text": "a", "lang": "hi", "pace": 1}).json()["mime"] == "audio/wav"


def test_api_stt_tts_502_on_sarvam_error(client, monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "sk")
    _patch_httpx(monkeypatch, lambda req: httpx.Response(500, json={"error": "x"}))
    r = client.post("/api/stt", files={"audio": ("a.wav", b"1", "audio/wav")}, data={"lang": "hi"})
    assert r.status_code == 502 and r.json() == {"error": "speech service failed"}
    r = client.post("/api/tts", json={"text": "a", "lang": "hi", "pace": 1})
    assert r.status_code == 502 and r.json() == {"error": "speech service failed"}


def test_api_tts_502_on_malformed_response(client, monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "sk")
    _patch_httpx(monkeypatch, lambda req: httpx.Response(200, json={"audios": []}))
    assert client.post("/api/tts", json={"text": "a", "lang": "hi"}).status_code == 502


def test_llm_sees_what_each_intent_means(monkeypatch):
    from app import config
    fc, calls = _fake_client({"intent": "no_sound", "contact_id": None, "place_id": None})
    monkeypatch.setattr(llm, "_client", lambda: fc)
    out = llm.classify("phone bilkul chup hai", config.family(), config.intents())
    assert out["intent"] == "no_sound" and out["slots"] == {}
    system = calls["system"]
    assert "no_sound = Complaint: no sound" in system  # a complaint intent's `about`
    assert "torch_on = Turn on torch" in system  # a fix intent's recipe title
    assert "complaint intent, not a fix" in system


def test_static_files_revalidate(client):
    r = client.get("/shared/intents.json")
    assert r.status_code == 200 and r.headers["cache-control"] == "no-cache"
