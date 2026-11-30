import json
import os
from functools import lru_cache
from pathlib import Path

VERSION = "0.1.0"
DEFAULT_MODEL = "claude-haiku-5-5"


def root() -> Path:
    """Repo root (or /app in Docker); web/ and shared/ live here."""
    env = os.environ.get("SAATHI_ROOT")
    return Path(env) if env else Path(__file__).resolve().parents[2]


def anthropic_key() -> str | None:
    return os.environ.get("ANTHROPIC_API_KEY") or None


def sarvam_key() -> str | None:
    return os.environ.get("SARVAM_API_KEY") or None


def model() -> str:
    return os.environ.get("ANTHROPIC_MODEL") or DEFAULT_MODEL


@lru_cache(maxsize=4)
def _load(path: str) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def intents() -> dict:
    return _load(str(root() / "shared" / "intents.json"))


def family() -> dict:
    return _load(str(root() / "shared" / "demo-family.json"))


def recipe(recipe_id: str) -> dict:
    return _load(str(root() / "shared" / "recipes" / f"{recipe_id}.json"))
