# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(The product's long-term home is an Android app with an Accessibility service, per SPEC.md §7. The Round 2 hackathon prototype is a web phone simulator, so it can run with `docker compose up` and on a public live link. Confirmed by the user on 2026-11-30.)

## Stack

Confirmed by the user: a FastAPI (Python) backend that holds every API key, and a static HTML/CSS/vanilla-JS frontend that simulates an Android phone with mock apps. Recipes are versioned JSON files shared by both, so a later Kotlin app can reuse them. Everything runs keyless: browser Web Speech (hi-IN) plus a rules intent matcher. Optional keys: Sarvam AI (STT/TTS) and Claude (intent fallback). Published as a public GitHub repo plus GitHub Pages (static build, which falls back to the in-browser rules).

## Users

- **Primary:** a grandparent in India with an Android phone, limited English, possibly weak eyesight. They need a phone task done now (call family, send a photo on WhatsApp, fix volume or data, turn on the torch, book an auto) and ideally want to learn to do it again.
- **Secondary:** a family helper (an adult child or grandchild) who sets the app up once on the grandparent's phone and receives help requests.
- **Evaluators (this round):** Scaler x Wispr hackathon judges who work on voice products. They will test speech quality, Hinglish, and latency.

## Product Purpose

Saathi is a voice-first phone helper. The user says what they need ("मंदिर जाना है"). Saathi says what it is about to do (no yes/no question; रुको or "नहीं" while it speaks cancels). Small safe jobs it then does itself; otherwise it highlights one control at a time in the other app and speaks one short instruction. After each tap it checks the screen and gives the next step, and at the end it says what happened. Success means the user finishes the task without a person helping, and after a week does some tasks without guidance.

## Positioning

**Saathi does what is safe, teaches the rest, and never touches your money.** After announcing it, Saathi does the small jobs that Android lets any app do through its own APIs: torch, volume, turning off silent mode, and placing a call. Everything inside another app (cab, WhatsApp, the Clock app), and the settings Android locks for ordinary apps (aeroplane mode since 4.2, mobile data since 5.0), it guides: one ring, one line, the user's tap. So the user learns those tasks, and a wrong guess can never book a ride or send a message by itself. Saathi never taps, types or submits inside another app, and never acts on banking, UPI or password screens. Task automation agents (for example Gemini) do everything *for* the user, including inside apps. Saathi teaches what matters in the user's language. (Changed from guide-only on 2026-11-30, at the user's request.)

## Operating Context

- Used at home or outdoors on a mid-range Android phone, often in bright daylight or a dim room, with reading glasses that may be elsewhere. Hands may be unsteady.
- Speech is Hindi or Hinglish, with regional accents, often in a noisy room (TV, traffic).
- Family setup happens once, on the grandparent's phone, with the family helper present.
- In the prototype, the "other apps" are mock screens: Phone/Dialer, WhatsApp, Settings/quick settings, Torch, a Clock app with one alarm, a generic cab app standing in for Rapido, and a mock UPI app used to show the safety block.

## Capabilities and Constraints

- v1 tasks: call a family member; send a photo on WhatsApp; fix volume, silent mode, mobile data, aeroplane mode; torch; turn off tomorrow's alarm (added 2026-11-30); guided auto booking; "call for help" (Madad); medicine reminders ("ले ली" / "बाद में").
- Complaints, not only commands: elderly users say "call nahi lag rahi" or "awaaz nahi aa rahi", not "aeroplane mode band karo". Saathi maps a complaint to a symptom, checks the phone's settings for that symptom's known causes (shared/diagnoses.json), and offers the fix for a cause that is really present, one at a time. Claude may only map words to a symptom; it never invents a cause or a fix. Added 2026-11-30.
- Always visible: **रुको** (stop), **फिर से** (repeat), **मदद** (call family).
- Out of scope: auto-booking, payments, UPI, reading or entering OTPs/PINs, bank apps, iOS, Play Store.
- Never declare a message, link or caller "safe". Never advise on medicines or doses.
- Disabled on banking, UPI and password screens. OTP and password fields are stripped on the phone before anything is sent.
- If the screen does not match the recipe: say so, stop guiding, offer मदद.
- Open: phone models, Android versions, exact dialect, who the family helper is.

## Brand Commitments

- Working name "Saathi" (साथी) is a placeholder.
- UI words from the spec are fixed: रुको, फिर से, मदद, ले ली, बाद में, हाँ.
- The mock cab app must not use Rapido's name, logo or branding. It is a generic stand-in labelled as a mock.

## Evidence on Hand

- SPEC.md: one family's experience. There are no user studies, testimonials, usage numbers or partners. None may be invented. All demo contacts, places and medicines are synthetic and labelled as demo data.

## Product Principles

1. Do what is safe, teach the rest: Saathi does only system-API jobs (torch, volume, ringer, a call) after saying what it will do, and never taps inside another app. Enforced in code and tests.
2. One thing at a time: one highlighted control, one short spoken line.
3. Announce before acting, and fail safely: say what is about to happen (रुको or "नहीं" cancels), and stop and offer मदद when unsure. (The yes/no question was removed on 2026-11-30 at the user's request: speech kept missing the "हाँ".)
4. Speak the user's language, slowly, and keep large buttons as a fallback for when speech fails.
5. Privacy by default: send the minimum, mask personal data, keep no audio or screen content.

## Accessibility & Inclusion

- Large text (body ≥ 20px equivalent on phone), high contrast (WCAG AA at minimum, AAA for instructions), large touch targets (≥ 56px).
- Slow, adjustable speech rate. Every spoken line is also shown as text.
- Must not rely on colour alone. The highlight needs a shape or motion cue too, and must respect reduced motion.
