# Saathi (साथी)

Saathi is a voice-first phone helper for elderly Hindi speakers. You say what you want ("राहुल को फ़ोन लगाओ"). Saathi says what it is about to do, with no yes/no question (रुको or "नहीं" while it speaks cancels). Small safe jobs that Android lets any app do (torch, volume, turning off silent mode, placing a call) Saathi then does itself. Everything inside another app, and the settings Android locks (aeroplane mode, mobile data), it teaches: one ring around the next control and one short spoken line, and the person does the tap. **Saathi does what is safe, teaches the rest, and never touches your money.** Saathi never taps, types or submits inside another app, and tests enforce it.

This repo is a web simulator: a phone in the browser with mock apps, plus an optional FastAPI backend. It is not the Android app.

- Live demo: https://akshat-2011.github.io/saathi/ (keyless mode: in-browser rules and Chrome speech). The link goes live once GitHub Pages deploys.
- Pitch: [pitch/Saathi-pitch.pdf](pitch/Saathi-pitch.pdf)
- Demo script: [pitch/demo-script.md](pitch/demo-script.md)

## Quick start

```
git clone https://github.com/Akshat-2011/saathi && cd saathi && docker compose up --build
```

Open http://localhost:8000. No `.env` is needed. Needs Docker Compose v2.24+ (for the optional `env_file`).

Without any keys you get the full phone simulator, the rules-based intent matcher (Hindi, Hinglish, English), all 8 guided tasks, medicine reminders, family setup, the judge panel, and spoken output through the browser's `speechSynthesis`. Listening uses Chrome's Web Speech recognition (see limitations). Features that need a key show "key not set"; `GET /api/info` returns `{"sarvam": false, "claude": false, ...}`.

## Optional keys

Copy `.env.example` to `.env` (never commit it).

| Variable | Enables | Notes |
|---|---|---|
| `SARVAM_API_KEY` | Sarvam speech-to-text and text-to-speech | STT `saaras:v4` with `mode: transcribe`; TTS `bulbul:v3` |
| `ANTHROPIC_API_KEY` | Claude fallback when the rules find no intent | The model picks a recipe id via a forced `pick_intent` tool; it never invents taps |
| `ANTHROPIC_MODEL` | Claude model | Default `claude-haiku-5-5` |
| `PORT` | Host port | Default `8000` |

If a provider call fails, the app falls back to the rules or to browser speech.

## Try it

Tap the mic and say (or type in the panel):

| Say | Then |
|---|---|
| "राहुल को फ़ोन लगाओ" | "राहुल बेटा को फ़ोन लगा रहा हूँ।" Saathi places the call itself (a real app can, with the call permission). |
| "torch jala do" | Saathi turns the torch on itself; no ring, no tap. |
| "mandir jaana hai" | Cab flow, guided: fare is read out, you decide, OTP step. |
| "awaaz nahi aa rahi" | A complaint, not a command. Saathi checks the phone: it is on silent, so it says so and fixes it ("मैं ठीक कर देता हूँ।"). Then it checks again: the volume is low too, so it fixes that next. |
| "call nahi lag rahi" | Saathi checks for aeroplane mode. On the demo phone it is off, so Saathi says the settings are fine and the network may be weak. |
| "kal ka alarm band kardo" | The ring goes to the घड़ी (Clock) app, then to the 5:00 AM alarm switch. Ask again and you get "पहले से" (already done) with no ring. |
| (tap the पेमेंट app yourself) | A payment screen: Saathi says it cannot help here and stays off. |
| "मदद" | Saathi calls the family helper itself (demo) and logs a help message. |

Watch for:

- The postmark ring: one target at a time.
- The judge panel: transcript, matched task id, source (rules / Claude / button), **taps by Saathi: 0** (it never taps inside an app), and **done by Saathi**, the safe jobs it did itself.
- The payment-app block: banking, UPI and password screens switch guidance off.
- The OTP is never read aloud or sent; the cab flow points at the box only.
- On a wrong screen Saathi stops and offers मदद instead of guessing.

## Tests

```
npm test                       # browser core, Node 22+
cd backend && python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt && .venv/bin/pytest
```

`#selftest`: open `http://localhost:8000/#selftest`. The page runs a scripted pass (registry ids in the DOM, torch, already-done, cab, mismatch, blocked, reminder) and sets `data-selftest="done"` on completion.

## Architecture

```
 browser (web/)                                   backend (optional)
 ┌──────────────────────────────┐   api/intent    ┌────────────────────┐
 │ speech.js  ->  intent.js     │ ──(no match)──> │ intent.py (rules)  │
 │ engine.js  <-  shared/recipes│   api/stt,tts   │ llm.py   -> Claude │
 │ screen.js (snapshot, redact) │ <────────────>  │ sarvam.py -> Sarvam│
 │ guide-overlay.js (ring only) │   api/help      │ redact.py          │
 │ mock apps in web/js/apps     │                 └────────────────────┘
 └──────────────────────────────┘
```

```
backend/        FastAPI app (app/), tests/, requirements*.txt
web/            phone simulator: index.html, css/, js/, js/apps/ (mock apps), test/
shared/
  recipes/      versioned recipe JSON, one per task, plus index.json
  intents.json  intent keywords and scoring rules
  demo-family.json, test-cases/   synthetic data and parity fixtures
pitch/          deck, Saathi-pitch.pdf, demo-script.md, sources.md
```

Recipes are versioned JSON: each step names an app, a screen id and a target id. A future Kotlin Accessibility-service app can reuse the same files and the same screen id registry. In this repo the browser's mock apps stand in for real apps. The engine only returns an action ("point at X, say Y"); it never touches the app.

## Safety and privacy (as built)

- Guide only. No code path in the engine, overlay or snapshot clicks, dispatches events to, or fills any element; a test greps for it.
- Banking, UPI and password screens are marked sensitive; the engine returns `blocked` and Saathi stays off.
- OTP, password and PIN elements are removed from snapshots before anything is spoken or sent, and are never read aloud.
- Text sent to the backend is redacted first (phone numbers and the like); only the minimum needed is sent.
- No audio or screen content is stored server-side; transcripts are not logged at info level.
- Medicine reminders run in the browser and survive reload. They are an aid, not a guarantee, and never give dose advice.
- Family alerts only with the user's consent, and only for help requests or an unanswered reminder.
- Pressing or saying मदद is the user's own request, so it alerts the family helper (demo log only). Unanswered-reminder alerts need the consent toggle.
- Saathi never says a message, link or caller is "safe".

## Limitations

- A web simulator, not the Android Accessibility-service app.
- Keyless listening needs Chrome, and Chrome's recognizer needs the internet. Without it, the app falls back to typed input and large task buttons.
- The Sarvam and Claude paths are covered by mocked tests only; they have not been run against the live APIs.
- Hindi (Hinglish and English accepted) with a Hindi/English UI. No other languages.
- The mock cab app ("सवारी") is a generic stand-in for a cab app such as Rapido. It has no affiliation and uses no Rapido name or branding.
- All contacts, places and medicines are synthetic demo data.
- No user numbers, accuracy or latency have been measured.
