"""Sarvam AI speech wrappers. Verified against the docs on 2026-11-30:
STT  https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe
TTS  https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert
Auth is the `api-subscription-key` header. No audio is stored; bytes are forwarded and dropped.
"""
import httpx

from . import config

STT_URL = "https://api.sarvam.ai/speech-to-text"   # multipart: file, model, language_code -> {"transcript"}
STT_MODEL = "saaras:v4"                            # docs: saaras:v4 (default) / saaras:v3 (legacy)
TTS_URL = "https://api.sarvam.ai/text-to-speech"   # json -> {"audios": [base64 wav]}
TTS_MODEL = "bulbul:v3"                            # docs: bulbul:v3 (default) / bulbul:v4-flash
TTS_SPEAKER = "priya"                              # a bulbul:v3 speaker (lowercase, model-specific)
TIMEOUT_S = 15.0
LANGS = {"hi": "hi-IN", "en": "en-IN"}


class SarvamError(Exception):
    pass


def lang_code(lang: str | None) -> str:
    return LANGS.get((lang or "hi").lower()[:2], "hi-IN")


def _headers() -> dict:
    return {"api-subscription-key": config.sarvam_key() or ""}


def transcribe(audio: bytes, filename: str, content_type: str, lang: str) -> str:
    try:
        with httpx.Client(timeout=TIMEOUT_S) as c:
            r = c.post(
                STT_URL,
                headers=_headers(),
                files={"file": (filename or "audio.wav", audio, content_type or "audio/wav")},
                data={"model": STT_MODEL, "language_code": lang_code(lang), "mode": "transcribe"},
            )
            r.raise_for_status()
            return r.json().get("transcript", "")
    except (httpx.HTTPError, ValueError) as e:
        raise SarvamError(type(e).__name__) from e


def synthesize(text: str, lang: str, pace: float | None) -> dict:
    body = {
        "text": text[:2500],
        "language_code": lang_code(lang),
        "model": TTS_MODEL,
        "speaker": TTS_SPEAKER,
        "pace": min(2.0, max(0.5, float(pace or 1.0))),
        "output_audio_codec": "wav",
    }
    try:
        with httpx.Client(timeout=TIMEOUT_S) as c:
            r = c.post(TTS_URL, headers=_headers(), json=body)
            r.raise_for_status()
            return {"audio_base64": r.json()["audios"][0], "mime": "audio/wav"}
    except (httpx.HTTPError, ValueError, KeyError, IndexError) as e:
        raise SarvamError(type(e).__name__) from e
