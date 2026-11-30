# SPEC: Voice phone helper for elderly users

Working name: **Saathi** (placeholder). Status: draft v0.1, 30 Nov 2026.

## 1. Problem
Elderly relatives own smartphones but struggle to use them. They need to get a task done now, and ideally learn to do it again.

This is based on one family's experience. The task list below is a guess until we watch real users.

## 2. Users
- **Primary:** grandparent with an Android phone, limited English, possibly weak eyesight.
- **Secondary:** family helper who sets up the app and gets help requests.

## 3. Core principle
**Guide, don't tap.** The app speaks and highlights. The user performs every tap in other apps. It never types, clicks or submits for them.

*Update 2026-11-30:* small safe jobs that Android lets any app do through its own APIs (torch, volume, turning off silent mode, placing a call) Saathi now does itself. The yes/no question is gone: Saathi says what it is about to do, and रुको or "नहीं" while it speaks cancels. Everything inside other apps, and aeroplane mode and mobile data (which Android locks), is still guided. New line: "Saathi does what is safe, teaches the rest, and never touches your money."

## 4. Scope (v1)
Tasks, in build order:
1. Call a family member
2. Send a photo on WhatsApp
3. Fix volume, silent mode, mobile data, aeroplane mode
4. Turn on the torch
5. Book an auto on Rapido (guided)
6. "Call for help" to a family member
7. Medicine reminders: family or user enters name and time as prescribed; the app speaks the reminder and asks them to tap "Le li" (taken) or "Baad mein" (later). These run inside our own app, so it sets and fires them itself. It never advises on medicines or doses. An unanswered reminder alerts family only with the user's consent.

Out of scope: auto-booking, payments, UPI, reading or entering OTPs/PINs, bank apps, iOS, Play Store release.

Later: scam warnings, recharge reminders, storage cleanup, practice mode.

## 5. User experience
1. Tap a large floating mic button.
2. Say what is needed, for example "Mandir jaana hai".
3. The app repeats what it understood and waits for "haan".
4. It highlights one control at a time and speaks one short instruction.
5. After each tap it checks the screen and gives the next step.
6. At the end it says what happened.

Always visible: **Ruko** (stop), **Phir se** (repeat), **Madad** (call family).

Large text, high contrast, slow speech, user's language.

## 6. Cab flow
| Step | App says or does | User does |
|---|---|---|
| 1 | Resolves "mandir" from saved places; asks if unclear | Confirms |
| 2 | Highlights Rapido icon | Taps |
| 3 | Guides to destination field; shows the address in large text | Types it or picks a recent place |
| 4 | Asks them to check the pickup point | Confirms or moves pin |
| 5 | Highlights Auto | Taps |
| 6 | Reads fare and destination aloud | Decides |
| 7 | Highlights Book | Taps |
| 8 | Reads driver name, vehicle number, arrival time | Listens |
| 9 | Reminds them to tell the ride OTP only to this driver; points to it without reading or storing it | Tells driver |

## 7. Architecture
- **Android app (Kotlin):** floating button, overlay highlight, Accessibility service that reads the screen.
- **Backend (Python, FastAPI):** speech-to-text, intent detection, step selection, text-to-speech. API keys stay here.
- **Recipes:** each task is a versioned file of steps: expected screen, target element, spoken line, success check.
- **LLM:** maps speech to a recipe and rephrases help. It does not invent taps for unknown screens.

Loop: listen → pick recipe → read screen → match step → highlight and speak → verify.

If the screen does not match: say so, stop guiding, offer Madad.

Speech and LLM providers: to be chosen after testing with the users' language and accent.

## 8. Safety and privacy
- The app never performs actions in other apps. Enforce in code.
- Medicine reminders work offline and survive a phone restart. They are an aid, not a guarantee.
- Disabled on banking, UPI and password screens.
- OTP and password fields are removed on the phone before anything is sent.
- Send only the minimum screen text needed; mask phone numbers, names and addresses where possible.
- Do not keep audio or screen content by default.
- Family sees help requests only, with the user's consent.
- Never declare a message, link or caller "safe".

## 9. Family setup
Add contacts, saved places, language, speech speed, helper number and medicine times. Done once, on the grandparent's phone.

## 10. Risks and open questions
| Risk | Action |
|---|---|
| Rapido terms bar automated programs or scripts; guide-only may still be questioned | Ask Rapido in writing before using the live app; demo on a mock screen |
| Google Play restricts Accessibility API use | Sideload for family; review policy before any release |
| Android may restrict Accessibility for sideloaded apps | Test setup on the actual phones early |
| Phone battery settings delay or block reminders | Test on the actual phones |
| App updates break recipes | Version recipes; fail safely |
| Overlay hides or misplaces a target | Test on the actual screen sizes |
| Noise, accent, dialect errors | Confirm intent; offer large buttons |
| Users ignore the app | Observe use before adding features |
| Gemini offers similar task automation | Focus on teaching and local language |

Open: phone models and Android versions, language, internet quality, who the family helper is.

## 11. Milestones
1. **Observe:** list what your grandparents actually get stuck on.
2. **Prototype:** mic, one recipe (call family), highlight overlay.
3. **Basic tasks:** items 1–4, 6 and 7.
4. **Cab:** mock Rapido screen first.
5. **Family trial:** two weeks.

## 12. Success measures (proposed targets)
- User completes a task without a person helping: 8 of 10 attempts.
- Zero wrong-target highlights on sensitive actions (book, send).
- After one week, user does at least two tasks without guidance.
- Help calls to family fall compared with the week before.
