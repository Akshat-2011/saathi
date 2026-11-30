# Saathi Round 2 Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A voice-first web phone simulator in which Saathi guides an elderly user through phone tasks on mock apps by highlighting one control at a time and speaking in Hindi. It starts with `docker compose up` and no keys, and ships with a public repo, a live link, a pitch deck PDF and a demo script.

**Architecture:** FastAPI serves the static web app and `/api/*`. The browser holds the "phone": mock apps render screens whose controls carry `data-a11y` ids. A screen reader module snapshots them, removing sensitive fields, the way the real Android Accessibility service would. A pure-JS guide engine matches the snapshot against a versioned JSON recipe and returns one action (highlight + speak, done, mismatch, blocked). Intent detection runs as rules from `shared/intents.json`, in Python on the server and in an identical JS port in the browser, so GitHub Pages works without a server. Optional Claude fallback and Sarvam STT/TTS run only on the server, when keys are set.

**Tech Stack:** Python 3.12, FastAPI, uvicorn, httpx, anthropic SDK (optional), pytest; vanilla ES modules, node:test (Node 22); Docker Compose; GitHub Pages.

**Spec:** `SPEC.md` (product), `PRODUCT.md` (confirmed decisions), surface brief `.impeccable/` (visual direction contract, written by the design round).

## Global Constraints

- Guide, don't tap: no code path in `web/js/engine.js`, `web/js/guide-overlay.js` or `web/js/screen.js` may call `.click()`, `dispatchEvent`, set `.value` on, or submit any mock-app element. A test greps for this.
- `docker compose up` must show the main screen with no `.env` and no keys. Features that need a key report "key not set" (`/api/info` returns `{"sarvam": false, "claude": false}`).
- `.env.example` lists every variable: `ANTHROPIC_API_KEY=`, `ANTHROPIC_MODEL=claude-haiku-5-5`, `SARVAM_API_KEY=`, `PORT=8000`. Never commit `.env`.
- Default UI language is Hindi (Devanagari); an English toggle exists. Speech understands Hindi, Hinglish (Roman) and English.
- Fixed words: रुको (stop), फिर से (repeat), मदद (call family), ले ली (taken), बाद में (later), हाँ / नहीं.
- Blocked: banking, UPI, password screens (snapshot `sensitive: true` → engine returns `blocked`). OTP and password elements are removed from snapshots and never spoken.
- Never say a message, link or caller is "safe". Never advise on medicines or doses.
- The mock cab app is generic ("सवारी", labelled "mock"). No Rapido name, logo or colours on screens. Docs may say it stands in for Rapido.
- All demo contacts, places and medicines are synthetic and labelled as demo data.
- No audio or screen content is stored server-side. Do not log transcripts at info level.
- Static paths are relative (`shared/...`, `api/...`) so the same `web/` works under FastAPI at `/` and on GitHub Pages under `/saathi/`.

## Review Focus

1. Speech returns Devanagari, Roman Hinglish, mixed script, or filler words ("अरे", "please", "ji") → same intent. Pinned by the parity fixture `shared/test-cases/intents.json` (Task 1, Task 2).
2. User taps the wrong control or opens another app mid-flow → engine returns `mismatch`, stops, offers मदद. It does not keep guiding on the wrong screen. (Task 1 test `mismatch stops guiding`.)
3. Task already satisfied (torch already on, volume already up) → `done` immediately with "पहले से ...", and no highlight. (Task 1 test `already satisfied`.)
4. Unknown or empty speech, or "नहीं" at confirmation → no recipe starts; large task buttons are offered. (Task 1 tests `unknown intent`, `confirm no`.)
5. Reminder fires while a guide is running, or after page reload / restart → it still fires; an unanswered reminder alerts family only if consent is on. (Task 3 test `reminder survives reload`, `no consent no alert`.)

---

### Task 1: Shared contracts + browser core (intent, engine, redaction)

**Files:**
- Create: `shared/recipes/index.json`, `shared/recipes/{call_family,whatsapp_photo,volume_up,silent_off,mobile_data_on,aeroplane_off,torch_on,cab_book}.json`
- Create: `shared/intents.json`, `shared/demo-family.json`, `shared/test-cases/intents.json`, `shared/test-cases/engine.json`
- Create: `web/js/intent.js`, `web/js/engine.js`, `web/js/redact.js`, `web/js/i18n.js` (template fill `fill(str, slots)`)
- Test: `web/test/intent.test.js`, `web/test/engine.test.js`, `web/test/redact.test.js`, `web/test/guide-only.test.js`
- Create: `package.json` (root, `"type":"module"`, `"test": "node --test web/test/"`. Note: on Node 22, pass explicit globs `web/test/*.test.js`)

**Interfaces (Produces):**

Recipe JSON (one file per task):
```json
{ "id": "torch_on", "version": "1.0.0", "app": "quick_settings",
  "title": {"hi": "टॉर्च जलाना", "en": "Turn on torch"},
  "slots": [],
  "confirm": {"hi": "आप टॉर्च जलाना चाहते हैं? हाँ बोलिए।", "en": "..."},
  "already": {"when": {"state": {"torch": true}}, "say": {"hi": "टॉर्च पहले से जल रही है।", "en": "..."}},
  "steps": [
    {"id": "open_qs", "screen": "home", "target": "sys.quick_settings_handle",
     "say": {"hi": "ऊपर पीली पट्टी को नीचे खींचिए या छुइए।", "en": "..."},
     "success": {"screen": "quick_settings"}},
    {"id": "tap_torch", "screen": "quick_settings", "target": "qs.torch",
     "say": {"hi": "टॉर्च वाले बटन को छुइए।", "en": "..."},
     "success": {"state": {"torch": true}}}
  ],
  "done": {"hi": "टॉर्च जल गई। बंद करने के लिए यही बटन फिर से छुइए।", "en": "..."} }
```
`target` and `say` may contain `{slot}` placeholders (e.g. `"dialer.contact.{contact_id}"`, `"{contact_name}"`). A step may have `"sensitive_action": true` (Book, Send), which means the highlight must be exact or the engine refuses. A step may have `"point_only": true` (OTP), which means highlight without reading the target's text.

Screen snapshot (produced by `web/js/screen.js` in Task 3; consumed here):
```js
{ app: "phone", screen: "dialer", sensitive: false,
  state: { torch: false, volume: 2, silent: true, mobile_data: false, aeroplane: false },
  elements: [{ id: "dialer.contact.rahul", role: "button", label: "राहुल (बेटा)" }] }
```

`web/js/intent.js`:
- `normalize(text: string): string`: lowercase, strip punctuation, collapse spaces, map Devanagari nukta/chandrabindu variants (हां→हाँ), drop filler words listed in `intents.json.fillers`.
- `detectIntent(text: string, family: Family, intents: IntentsDoc): {intent: string|null, slots: object, confidence: number, missing: string[]}`. Keyword scoring: each matched keyword phrase adds its weight; the highest score ≥ `intents.threshold` wins; ties go to the earlier intent in the file. Slots: `contact_id`/`contact_name` from `family.contacts[].aliases`; `place_id`/`place_name`/`place_address` from `family.places[].aliases`. Intents with a required slot that is not found return it in `missing`. Non-recipe intents: `help` (मदद), `reminders`, `stop`, `repeat`.
- `isYes(text): boolean`, `isNo(text): boolean` (हाँ/haan/ha/ji/जी/yes/ok/ठीक/theek; नहीं/nahi/na/no/mat/मत).

`web/js/engine.js` (pure, no DOM):
- `createSession(recipe, slots, lang) → Session` (`{recipe, slots, lang, index: 0, status: "running"}`)
- `nextAction(session, snapshot) → Action`, one of:
  - `{type: "guide", stepId, target, say, pointOnly}`
  - `{type: "done", say}`
  - `{type: "mismatch", say}` (status → "stopped"). Say: "यह स्क्रीन अलग है। मैं यहाँ रुक रहा हूँ। मदद चाहिए तो मदद बटन दबाइए।"
  - `{type: "blocked", say}` (snapshot.sensitive). Say: "यह पैसे या पासवर्ड वाली स्क्रीन है। यहाँ मैं मदद नहीं करता। ज़रूरत हो तो परिवार को बुलाइए।"
- Algorithm: if `index===0` and `recipe.already` matches → done with `already.say`. Then, while the current step's `success` matches the snapshot, increment `index`; past the last step → done. If `snapshot.screen === step.screen` and the target id is present in `snapshot.elements` → guide. If the screen equals the *previous* step's screen (user hasn't moved yet) or the step's own screen without a visible target → guide again with the same line. Otherwise → mismatch.
- `success` matcher: `{screen}` equals; `{state:{k:v}}` all equal; `{element: id}` present; keys combine with AND.

`web/js/redact.js`: `redactText(s): string` masks 10-digit and +91 phone numbers → `[फ़ोन]`, 4–6 digit standalone codes → `[कोड]`, emails → `[ईमेल]`. `stripSensitive(snapshot): snapshot` drops elements with `role` in `["otp","password","pin"]`.

`shared/demo-family.json`: `{ demo: true, language: "hi", speech_rate: 0.85, helper_contact_id: "rahul", consent_alert_family: true, contacts: [{id, name, relation, aliases[], phone_masked}], places: [{id, name, address, aliases[]}], medicines: [{id, name, times: ["09:00","21:00"]}] }`. At least 3 contacts (राहुल बेटा, प्रिया बेटी, सुनीता बहू), 3 places (मंदिर, अस्पताल, सब्ज़ी मंडी) with synthetic addresses, 2 medicines named generically as the family would ("BP की गोली", "शुगर की गोली") with no doses.

`shared/test-cases/intents.json`: ≥ 30 `{text, intent, slots?}` cases covering Devanagari, Roman Hinglish, English, fillers, typos ("torch jala do", "राहुल को फ़ोन लगाओ", "beta ko call karo", "awaaz badhao", "phone silent se hatao", "internet nahi chal raha", "mandir jaana hai", "auto chahiye mandir ke liye", "प्रिया को फोटो भेजनी है", "dawai", "madad", gibberish → null).

- [ ] Step 1: Write the shared JSON files above (recipe steps: see Task 3 screen ids; ids listed in the Screen ID Registry below).
- [ ] Step 2: Write the failing tests: intent parity over `shared/test-cases/intents.json`; engine cases from `shared/test-cases/engine.json` (each `{recipe, slots, snapshots[], expect[]}`) including `already satisfied`, `mismatch stops guiding`, `blocked on sensitive`, `full cab flow`, `point_only OTP never includes digits`; `redact` cases; `guide-only` test that reads the source of `engine.js`, `guide-overlay.js` and `screen.js` (when present) and asserts no `/\.click\(|dispatchEvent|\.submit\(|\.value\s*=/`.
- [ ] Step 3: Run `npm test`. Expected: FAIL (modules missing).
- [ ] Step 4: Implement `intent.js`, `engine.js`, `redact.js`, `i18n.js`.
- [ ] Step 5: Run `npm test`. Expected: all pass.
- [ ] Step 6: Commit `feat: shared recipes, intents, guide engine`.

**Screen ID Registry** (the contract between recipes and mock apps; Task 3 must render exactly these ids):
- home: `app.phone`, `app.whatsapp`, `app.settings`, `app.cab`, `app.upi`, `app.camera_gallery`, `sys.quick_settings_handle`
- phone/dialer: screen `dialer`: `dialer.contact.<id>`; screen `calling`: `call.end`
- whatsapp: screen `wa_chats`: `wa.chat.<id>`; screen `wa_chat`: `wa.attach`; screen `wa_attach`: `wa.attach.gallery`; screen `wa_gallery`: `wa.photo.1`; screen `wa_preview`: `wa.send` (sensitive_action); screen `wa_chat` + state `wa_sent:true` = success
- quick settings: screen `quick_settings`: `qs.torch`, `qs.silent`, `qs.mobile_data`, `qs.aeroplane`, `qs.volume_up`; state keys `torch, silent, mobile_data, aeroplane, volume (0–5)`
- cab: `cab_home`: `cab.where_to`; `cab_search`: `cab.recent.<place_id>`; `cab_pickup`: `cab.pickup_confirm`; `cab_vehicle`: `cab.vehicle.auto`; `cab_fare`: `cab.fare` (read), `cab.book` (sensitive_action); `cab_booked`: `cab.driver` (read), `cab.otp` (role `otp`, point_only)
- upi: screen `upi_home`, `sensitive: true`
- Saathi's own overlay (not part of snapshots): `saathi.mic`, `saathi.stop`, `saathi.repeat`, `saathi.help`

---

### Task 2: FastAPI backend + Docker

**Files:**
- Create: `backend/app/{__init__,main,intent,llm,sarvam,redact,config}.py`, `backend/requirements.txt`, `backend/tests/{test_intent,test_api,test_redact}.py`
- Create: `Dockerfile` (root; python:3.12-slim; copies `backend/`, `web/`, `shared/`), `docker-compose.yml`, `.env.example`, `.dockerignore`, `.gitignore`

**Interfaces:**
- Consumes: `shared/intents.json`, `shared/demo-family.json`, `shared/test-cases/intents.json`, `shared/recipes/*` (Task 1).
- Produces (HTTP):
  - `GET /api/health` → `{"ok": true}`
  - `GET /api/info` → `{"sarvam": bool, "claude": bool, "model": str|null, "version": "0.1.0"}`
  - `POST /api/intent` `{text, lang}` → same shape as JS `detectIntent` plus `"source": "rules"|"claude"`. Redacts `text` first. Claude is called only when rules return `intent: null` and the key is set; Claude must pick from the known intent ids (tool / JSON schema with an `enum`) or return null; it never produces steps.
  - `POST /api/stt` multipart `audio` + `lang` → `{"text": str}`; returns 503 `{"error": "key not set"}` without `SARVAM_API_KEY`.
  - `POST /api/tts` `{text, lang, pace}` → `{"audio_base64": str, "mime": "audio/wav"}`; 503 without key.
  - `POST /api/help` `{reason}` → `{"sent": false, "demo": true}` (logs a demo help request; no real SMS).
  - Static: `/shared/*` → `shared/`, `/` → `web/` (html=True).
- `docker-compose.yml`: one service `saathi`, `build: .`, `ports: ["${PORT:-8000}:8000"]`, `env_file: [{path: .env, required: false}]`, healthcheck on `/api/health`.

- [ ] Step 1: Write the failing pytest: parity over `shared/test-cases/intents.json`; `/api/info` false without keys; `/api/stt` and `/api/tts` → 503 "key not set"; `/api/intent` does not call Claude when the key is missing; redaction cases identical to Task 1.
- [ ] Step 2: Run `cd backend && python -m pytest -q`. Expected: FAIL.
- [ ] Step 3: Implement. Use the `claude-api` skill for the SDK call (model from `ANTHROPIC_MODEL`, default `claude-haiku-5-5`, strict tool schema, timeout 4 s). Verify the Sarvam endpoints against docs.sarvam.ai (STT `saarika`, TTS `bulbul`, header `api-subscription-key`) and record the verified model names in README.
- [ ] Step 4: Run pytest. Expected: PASS. Then `docker compose up --build -d` and `curl localhost:8000/` (200, index) and `curl localhost:8000/api/info`.
- [ ] Step 5: Commit `feat: FastAPI backend, docker compose`.

---

### Task 3: Phone simulator UI, guide overlay, speech, reminders, family setup

Built under the impeccable direction contract (surface brief) and craft floor. Code-led.

**Files:**
- Create: `web/index.html`, `web/css/*.css`, `web/js/app.js` (orchestrator), `web/js/screen.js` (snapshot from DOM `[data-a11y]` + phone state, then `stripSensitive`), `web/js/guide-overlay.js` (positions the highlight ring over the target's bounding box; never touches the target), `web/js/speech.js` (`listen(lang) → Promise<string>`, `speak(text, {lang, rate})`; Sarvam via `/api/*` when `/api/info` says so, else Web Speech; typed fallback), `web/js/apps/{home,dialer,whatsapp,quick-settings,cab,upi}.js`, `web/js/reminders.js`, `web/js/setup.js`, `web/js/api.js` (fetch wrappers that resolve to `null` on 404 / network error so Pages works).
- Test: `web/test/reminders.test.js` (pure scheduling: `dueReminders(meds, log, now)`, `snooze`, `shouldAlertFamily(entry, consent, now)` after 30 min unanswered), `web/test/screen.test.js` (with a minimal fake DOM object: OTP role removed).

**Interfaces:**
- Consumes: Task 1 modules and the Screen ID Registry; Task 2 HTTP (optional).
- Layout: the phone frame (≈ 390×844) centred, with a side panel for judges on wide screens (transcript, "what Saathi understood", provider status, demo controls: language toggle, reset, family setup). On mobile widths, the phone fills the screen.
- Saathi overlay inside the phone: a floating mic (≥ 72px), and a persistent bar रुको / फिर से / मदद; a caption strip showing every spoken line in large text; the highlight ring + an arrow / pulse (reduced-motion: a static thick ring).
- Flow: mic → listen → `detectIntent` (server if available, else local) → speak confirm → listen for हाँ/नहीं (or big हाँ/नहीं buttons) → `createSession` → on every mock-app screen change, `screen.snapshot()` → `nextAction` → overlay + speak. Unknown → speak "समझ नहीं आया" and show the big task-button grid.
- Reminders: persisted in `localStorage` (`saathi.meds`, `saathi.medlog`), checked every 15 s plus on load (survives reload). A fired reminder takes over the screen with the medicine name as entered, the time, and ले ली / बाद में (snooze 10 min). Demo button "अभी रिमाइंडर चलाओ". No dose text anywhere.
- Family setup screen: contacts, places, language, speech speed, helper, medicines, consent toggle; saved to `localStorage` (`saathi.family`), defaulting to `shared/demo-family.json`.
- `#selftest` hash: runs the torch flow and the cab flow with simulated taps from a *test driver* (outside engine/overlay) and sets `document.body.dataset.selftest = "done"`.

- [ ] Steps: failing tests → implement pure reminder/screen logic → tests pass → build UI under the direction contract → manual check in Chrome at 1440 and 390 → run `impeccable detect --json web/` → commit `feat: phone simulator UI`.

---

### Task 4: Submission material

**Files:** `README.md`, `AGENTS.md`, `pitch/deck.html` → `pitch/Saathi-pitch.pdf` (≤ 30 pages, ≤ 10 MB, text-based: only the text is read), `pitch/demo-script.md` (≤ 3:00 shot list with live voice), `.github/workflows/pages.yml` (runs `npm test`, copies `web/` + `shared/` into `_site/`, deploys).

Deck must cover: problem and solution, users, addressable market (sourced numbers only, each with source and year; otherwise "estimate" with reasoning), third-party dependencies with cost and availability risks (Web Speech API: Chrome-only, cloud-processed; Sarvam AI STT/TTS: pricing per verified page; Anthropic Claude Haiku pricing per verified page; Android Accessibility API Play policy; Rapido terms), go-to-market plan, safety model, roadmap (Kotlin app), honest limitations. No invented users, testimonials or partnerships.

- [ ] Steps: write → render PDF with headless Chrome → check page count and size → commit.

---

### Task 5: Integration, review, publish

- [ ] `npm test` and `pytest` green; `docker compose up --build` from a clean clone with no `.env` shows the main screen; `#selftest` reaches `done` in headless Chrome.
- [ ] Impeccable finish review (shipped reviewer) → fixes → documenter writes DESIGN.md.
- [ ] Secret scan; `gh repo create Akshat-2011/saathi --public`; push; enable Pages; verify the live URL runs `#selftest`.
