# AGENTS.md

## What this is

Saathi: a Hindi voice helper for elderly phone users. It says what it is about to do (no yes/no question; रुको or "नहीं" cancels), then does small system-API jobs itself (torch, volume, silent off, placing a call; recipes with `"mode": "do"`) and guides everything else (ring plus one spoken line). It never taps inside another app. This repo is a browser phone simulator (`web/`), an optional FastAPI backend (`backend/`), and shared contracts (`shared/`) that a future Android app will reuse. Specs: `SPEC.md`, `PRODUCT.md`, `docs/superpowers/plans/`.

## Layout

- `web/` static app; relative paths only. `js/engine.js` (recipe stepper), `intent.js`, `screen.js` (snapshot and redaction), `guide-overlay.js`, `js/apps/` (mock apps and screen registry).
- `backend/app/` FastAPI: `intent.py`, `llm.py` (Claude), `sarvam.py`, `redact.py`, `main.py`. Tests in `backend/tests/`.
- `shared/recipes/*.json` versioned recipes; `shared/intents.json`; `shared/test-cases/` parity fixtures; `shared/demo-family.json`.
- `pitch/` deck and demo script.

## Commands

- `npm test` (Node 22): `node --test web/test/*.test.js`
- `cd backend && python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt && .venv/bin/pytest`
- `docker compose up --build`, then http://localhost:8000
- Browser self-test: open `/#selftest`; expect `data-selftest="done"`.

## Hard rules

1. Guide, don't tap. `engine.js`, `guide-overlay.js` and `screen.js` must never call `.click()`, `dispatchEvent`, set `.value`, or submit any mock-app element. `web/test/guide-only.test.js` enforces it; do not weaken it. The do-set is exactly torch_on, volume_up, silent_off and call_family, and it changes the phone only through `phone.system()` / `phone.startCall()` (`web/test/do-or-guide.test.js`). Aeroplane mode and mobile data stay guided: Android does not let a normal app change them.
2. Keyless start. `docker compose up` must work with no `.env` and no keys. Key-dependent features report "key not set"; `/api/info` reports `sarvam`/`claude` false.
3. Recipes and the Screen ID Registry are a contract. Every screen and target id in `shared/recipes/*.json` must exist in `web/js/apps/`; `web/test/registry.test.js` checks it. Change both sides together and bump the recipe `version`.
4. Intent parity. `web/js/intent.js` and `backend/app/intent.py` implement the same rules. Change both and `shared/test-cases/intents.json` in one commit; both test suites must pass.
5. Never read, speak, store or send an OTP or password. Those elements are stripped from snapshots; redact text before it leaves the browser.
6. Blocked screens: banking, UPI and password screens (`sensitive: true`) make the engine return `blocked`. Never guide there.
7. No medical advice. Reminders never mention doses or advise on medicines.
8. Never say a message, link or caller is "safe".
9. Synthetic data only, labelled as demo. No real names, numbers or addresses.
10. Hindi (Devanagari) is the default UI language; keep the English toggle. Speech handling accepts Devanagari, Hinglish and English. Fixed words: रुको, फिर से, मदद, ले ली, बाद में, हाँ, नहीं.
11. The mock cab app stays generic ("सवारी", labelled mock). No Rapido name, logo or colours.
12. Static paths stay relative (`shared/...`, `api/...`) so `web/` works at `/` under FastAPI and under `/saathi/` on GitHub Pages. `.github/workflows/pages.yml` puts `web/*` and `shared/` side by side in `_site/`.
13. Store no audio or screen content server-side; do not log transcripts at info level.
14. Never commit `.env`. `.env.example` lists every variable.
