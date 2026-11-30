import logging

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import config, llm, sarvam
from .intent import detect_intent
from .redact import redact_text

log = logging.getLogger("saathi")


class IntentIn(BaseModel):
    text: str = ""
    lang: str = "hi"


class TtsIn(BaseModel):
    text: str
    lang: str = "hi"
    pace: float | None = 1.0


class HelpIn(BaseModel):
    reason: str = ""


def create_app() -> FastAPI:
    app = FastAPI(title="Saathi", version=config.VERSION)

    @app.middleware("http")
    async def revalidate_static(request, call_next):
        # The web app is plain ES modules: make the browser revalidate them, so a rebuilt
        # image never runs an old app.js against new shared JSON.
        resp = await call_next(request)
        if not request.url.path.startswith("/api/"):
            resp.headers["Cache-Control"] = "no-cache"
        return resp

    @app.get("/api/health")
    def health():
        return {"ok": True}

    @app.get("/api/info")
    def info():
        claude = bool(config.anthropic_key())
        return {"sarvam": bool(config.sarvam_key()), "claude": claude,
                "model": config.model() if claude else None, "version": config.VERSION}

    @app.post("/api/intent")
    def intent(body: IntentIn):
        text = redact_text(body.text)  # redact before anything else touches it
        fam, ints = config.family(), config.intents()
        result = detect_intent(text, fam, ints)
        source = "rules"
        if result["intent"] is None and config.anthropic_key():
            try:
                picked = llm.classify(text, fam, ints)
            except Exception:  # noqa: BLE001 - never fail the request over the optional fallback
                picked = None
            if picked and picked.get("intent"):
                it = next(i for i in ints["intents"] if i["id"] == picked["intent"])
                slots = picked.get("slots", {})
                missing = [r for r in it.get("requires", [])
                           if not slots.get("contact_id" if r == "contact" else "place_id")]
                result = {"intent": picked["intent"], "slots": slots, "confidence": 0.5, "missing": missing}
                source = "claude"
        return {**result, "source": source}

    @app.post("/api/stt")
    async def stt(audio: UploadFile = File(...), lang: str = Form("hi")):
        if not config.sarvam_key():
            return JSONResponse({"error": "key not set"}, status_code=503)
        data = await audio.read()
        try:
            text = sarvam.transcribe(data, audio.filename, audio.content_type, lang)
        except sarvam.SarvamError:
            return JSONResponse({"error": "speech service failed"}, status_code=502)
        return {"text": text}

    @app.post("/api/tts")
    def tts(body: TtsIn):
        if not config.sarvam_key():
            return JSONResponse({"error": "key not set"}, status_code=503)
        try:
            return sarvam.synthesize(body.text, body.lang, body.pace)
        except sarvam.SarvamError:
            return JSONResponse({"error": "speech service failed"}, status_code=502)

    @app.post("/api/help")
    def help_(body: HelpIn):
        log.info("demo help request (no SMS sent)")
        return {"sent": False, "demo": True}

    # Static mounts go last so /api/* routes win.
    r = config.root()
    app.mount("/shared", StaticFiles(directory=r / "shared", check_dir=False), name="shared")
    app.mount("/", StaticFiles(directory=r / "web", html=True, check_dir=False), name="web")
    return app


app = create_app()
