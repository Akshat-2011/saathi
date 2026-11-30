// Orchestrator: mic → listen → understand → announce → do it, or guide one step at a time.
// Saathi reads the phone (screen.js), decides (engine.js), points (guide-overlay.js) and speaks
// (speech.js). The user's finger does every tap.
import { detectIntent, isNo } from "./intent.js";
import { findCauses } from "./diagnose.js";
import { createSession, nextAction } from "./engine.js";
import { fill, pick, slotsFor, spokenLang } from "./i18n.js";
import { redactText } from "./redact.js";
import { snapshot } from "./screen.js";
import { createOverlay } from "./guide-overlay.js";
import * as speech from "./speech.js";
import { getInfo, apiPost, loadShared } from "./api.js";
import { load, save, remove, KEYS } from "./storage.js";
import { createPhone } from "./phone.js";
import { h } from "./dom.js";
import { icon } from "./icons.js";
import { STR, TASK_ICONS } from "./strings.js";
import { baseName, initialOf, localeOf, localizeFamily, matchEntry, reminderReply, splitSentences, timeLabel } from "./text.js";
import * as R from "./reminders.js";
import { normalizeFamily, renderSetup, setupMessage } from "./setup.js";
import { modeAfterReminder } from "./flow.js";
import { createBubbleUI } from "./bubble.js";
import { createRocker } from "./hardware.js";
import { intersects } from "./dock.js";

const $ = (id) => document.getElementById(id);

const S = {
  lang: "hi",
  family: null,
  demoFamily: null,
  intents: null,
  recipes: {},
  order: [],
  samples: [], // demo sample lines, shared/samples.json
  info: null,
  caps: null,
  mode: "idle", // idle | pick | announce | prestep | guiding | reminder
  pending: null, // { intent, recipe, slots, missing[] } while asking for a name/place or announcing
  start: null, // { recipe, slots } between the announcement and the first step
  session: null,
  lastAction: null,
  lastStepId: null,
  lastLine: "",
  guideSeq: 0,
  listenSeq: 0,
  userTaps: 0,
  saathiDid: 0, // jobs Saathi did itself through a system API (never a tap)
  clockOffset: 0,
  medlog: [],
  blockedSpoken: false, // the money-screen block was already spoken for this visit
  since: 0, // first time this browser opened Saathi; earlier scheduled times never fire
  reminder: null,
  beforeReminder: null,
  heard: [],
  events: [],
  understood: null,
  selftest: false,
  micBlocked: false,
  holdReminders: false, // true while a मदद call is being set up and guided
  sticky: false, // mismatch / blocked: the card stays open until रुको or a dismiss
  foldTimer: 0,
  spoken: [], // every line Saathi showed, for the self-test's OTP check
  audio: [], // every line Saathi spoke (Devanagari in Hinglish mode)
};

/** UI text in one language. `slots` may be a function of the language (e.g. a time label). */
const tIn = (lang, k, slots) => fill(STR[lang]?.[k] ?? STR.hi[k] ?? k, slotsFor((typeof slots === "function" ? slots(lang) : slots) ?? {}, lang));
const t = (k, slots) => tIn(S.lang, k, slots);
/** A spoken line: `say` is shown in S.lang, `speak` is what the voice reads (hi for Hinglish). */
function line(make) {
  const shown = make(S.lang);
  const sp = spokenLang(S.lang);
  return { say: shown, speak: sp === S.lang ? shown : make(sp) };
}
const tl = (k, slots) => line((l) => tIn(l, k, slots));
const recipeLine = (obj, slots) => line((l) => fill(pick(obj, l), slotsFor(slots, l)));
/** The self-test never writes to this browser's storage. */
const store = (key, value) => (S.selftest ? true : save(key, value));
const unstore = (key) => { if (!S.selftest) remove(key); };
const now = () => Date.now() + S.clockOffset;
let phone;
let overlay;
let ui; // the bubble and caption card
let rocker;

/* ---------- slots ---------- */

/** Slots for a contact or place, with Roman "@hl" twins for Hinglish when the family gave them. */
const contactSlots = (c) => (c ? {
  contact_id: c.id, contact_name: c.name, contact_spoken: c.spoken_name || baseName(c.name),
  "contact_name@hl": c.name_hl || "", "contact_spoken@hl": c.spoken_name_hl || baseName(c.name_hl ?? ""),
} : {});
const placeSlots = (p) => (p ? {
  place_id: p.id, place_name: p.name, place_address: p.address, "place_name@hl": p.name_hl || "", "place_address@hl": p.address_hl || "",
} : {});
/** detectIntent gives ids and Devanagari names; add the @hl twins from this browser's family. */
function enrichSlots(slots = {}) {
  const c = S.family.contacts.find((x) => x.id === slots.contact_id);
  const p = S.family.places.find((x) => x.id === slots.place_id);
  return { ...slots, ...contactSlots(c), ...placeSlots(p) };
}
const intentDef = (id) => S.intents.intents.find((i) => i.id === id);

/* ---------- caption and speech ---------- */

/** The done postmark lives inside the caption pane (floated top-right, text wraps round it),
 * so it never reaches the mock app or its nav bar. One element, kept across caption changes. */
let stampNode = null;
const stampEl = () => (stampNode ??= document.getElementById("done-stamp"));
const stamped = () => !stampEl().hidden;

function setCaption(text, active = -1) {
  const parts = splitSentences(text);
  const cap = $("caption");
  const spans = parts.map((p, i) => h("span", { class: `cap-s${active === -1 || i === active ? " is-now" : ""}` }, `${p} `));
  cap.replaceChildren(...(stamped() ? [stampEl()] : []), ...spans);
}
const sentenceSpans = () => [...$("caption").querySelectorAll(":scope > .cap-s")];

function followSentence(i) {
  const spans = sentenceSpans();
  spans.forEach((s, k) => s.classList.toggle("is-now", k === i));
  const el = spans[i];
  if (el) $("caption").scrollTo({ top: Math.max(0, el.offsetTop - 4), behavior: "smooth" });
}

/** Show and speak one line: a {say, speak} pair (from tl, recipeLine or an engine action). */
async function say(ln, { log = true } = {}) {
  const shown = typeof ln === "string" ? ln : ln?.say;
  const spoken = typeof ln === "string" ? ln : ln?.speak ?? shown;
  if (!shown) return true;
  S.lastLine = { say: shown, speak: spoken };
  S.spoken.push(shown);
  S.audio.push(spoken);
  if (log) addHeard("saathi", shown);
  openCard();
  $("caption-live").textContent = shown;
  setCaption(shown, 0);
  // Sentences are counted on the spoken line; the caption follows the same index.
  const ok = await speech.speak(spoken, { lang: spokenLang(S.lang), rate: S.family.speech_rate, onSentence: followSentence });
  maybeFold(4000);
  if (ok) {
    const spans = sentenceSpans();
    spans.forEach((s) => s.classList.add("is-now"));
    // With the done postmark showing, rest at the top so the stamp stays in view.
    const last = spans[spans.length - 1];
    $("caption").scrollTo({ top: stamped() || !last ? 0 : Math.max(0, last.offsetTop - 4) });
  }
  return ok;
}

/* ---------- the bubble and the card ---------- */

function openCard() {
  clearTimeout(S.foldTimer);
  ui?.show();
}

/** Fold the card back into the bubble once Saathi has nothing open: no task, question or tray. */
const canFold = () => S.mode === "idle" && !S.session && !S.start && $("tray").hidden && !S.sticky
  && !S.reminder && !speech.isSpeaking() && !speech.isListening();
function maybeFold(ms) {
  clearTimeout(S.foldTimer);
  S.foldTimer = setTimeout(() => { if (canFold()) ui?.hide(); }, ms);
}

/** The ring moved: re-dock the card away from it and move the bubble off it. */
function relayout() {
  ui?.dock();
  ui?.placeBubble();
}

/** A tap anywhere outside the card: dismiss a finished or stopped card, or an open picker. */
function onOutsidePointer(e) {
  if (!ui?.open || $("card").contains(e.target) || $("bubble").contains(e.target) || $("reminder").contains(e.target)) return;
  const picker = !$("tray").hidden;
  if (picker && (S.mode === "pick" || S.mode === "idle")) {
    quietStop();
    ui.hide();
    return;
  }
  if (S.mode === "idle" && !S.session && !S.start) {
    S.sticky = false;
    helpAttention(false);
    clearTimeout(S.foldTimer);
    ui.hide();
  }
}

/** The bubble, the mic in the card, or the volume-hold shortcut: open and listen. */
async function micPress() {
  openCard();
  // While a question waits for its answer the mic is already open: a tap must not close it
  // (that used to end the turn with nothing heard, and the हाँ that followed was lost).
  if (speech.isListening()) { if (!asking()) speech.stopListening(); return; }
  if (!speech.canListen()) {
    if (S.mode === "idle") showTray("typed");
    await say(tl("noSpeech"));
    $("tray-input")?.focus();
    return;
  }
  const text = await listenOnce();
  if (text !== null) onHeard(text, "voice");
}

/* ---------- side buttons: volume rocker and the 3 s accessibility shortcut ---------- */

function volumeToast(level) {
  const toast = $("vol-toast");
  toast.replaceChildren(icon("volume"), h("span", { class: "vt-bars" }, Array.from({ length: 5 }, (_, i) => h("i", { class: i < level ? "is-on" : "" }))));
  toast.hidden = false;
  clearTimeout(volumeToast.t);
  volumeToast.t = setTimeout(() => { toast.hidden = true; }, 1500);
}

function onHold(p, ms) {
  if (ms < 250) return; // a short press shows nothing
  $("hold-toast").hidden = false;
  $("hold-bar").style.strokeDashoffset = String(100 - p * 100);
  const left = Math.max(0, Math.ceil((1 - p) * 3));
  $("hold-text").textContent = p >= 1 ? t("holdDone") : t("holdHint", { n: left });
  const live = p >= 1 ? t("holdDone") : t("holdHint", { n: left });
  if ($("hold-live").textContent !== live) $("hold-live").textContent = live;
}

function setupRocker() {
  rocker = createRocker([{ el: $("key-up"), dir: 1 }, { el: $("key-down"), dir: -1 }], {
    onVolume(dir) {
      const level = Math.max(0, Math.min(5, (phone.state.volume ?? 0) + dir));
      phone.press(dir > 0 ? "hw.volume_up" : "hw.volume_down", { volume: level });
      volumeToast(level);
    },
    onShortcut() {
      setTimeout(() => { $("hold-toast").hidden = true; }, 700);
      micPress();
    },
    onHold,
    onRelease(kind) {
      if (kind !== "shortcut") { $("hold-toast").hidden = true; $("hold-live").textContent = ""; }
    },
  });
}

function setMic(on) {
  const mic = $("btn-mic");
  mic.classList.toggle("is-listening", on);
  mic.setAttribute("aria-pressed", on ? "true" : "false");
  $("mic-live").textContent = on ? t("listening") : "";
  // While a question is open (हाँ / नहीं, a name, a place, a reminder) it stays on screen.
  if (on && !asking()) setCaption(t("listening"));
}

const asking = () => ["pick", "reminder"].includes(S.mode);

/** The user answered by touch: drop any listening still running for that question. */
function stopEars() {
  S.listenSeq++;
  speech.abortListening();
  setMic(false);
}

/** How long to wait for the first word: an answer to a question gets longer, older users read first. */
const QUESTION_WAIT_MS = 10000;

async function listenOnce() {
  if (!speech.canListen()) { showTray("typed"); return null; }
  speech.cancelSpeech();
  const seq = ++S.listenSeq;
  setMic(true);
  const waitMs = asking() ? QUESTION_WAIT_MS : undefined;
  const { text, error } = await speech.listen(S.lang, { waitMs, onInterim: (s) => { if (!asking()) setCaption(s || t("listening")); } });
  setMic(false);
  if (seq !== S.listenSeq || error === "aborted") return null;
  if (["not-allowed", "service-not-allowed", "audio-capture", "start-failed"].includes(error)) {
    // Keep any question on screen (हाँ / नहीं, names, places); stop listening by itself from now on.
    S.micBlocked = true;
    if (S.mode === "idle") showTray("typed");
    await say(tl("micDenied"));
    return null;
  }
  S.micBlocked = false;
  if (error === "stt-failed") { await say(tl("sttFailed")); return null; }
  if (error === "network") {
    S.micBlocked = true;
    if (S.mode === "idle") showTray("typed");
    await say(tl("sttNetwork"));
    return null;
  }
  return text ?? "";
}

/** After a question (which name, which place, a reminder), open the mic by itself. */
async function autoListen() {
  if (S.selftest || S.micBlocked || !speech.canListen()) return;
  const mode = S.mode;
  // Let the speaker's last syllable die away so the mic does not hear Saathi's own voice.
  await new Promise((r) => setTimeout(r, 250));
  if (S.mode !== mode || speech.isSpeaking() || speech.isListening()) return;
  const text = await listenOnce();
  if (text === null || S.mode !== mode) return;
  if (!text) {
    if (mode === "reminder") setCaption(t("medSay", medSlots(S.reminder)));
    return;
  }
  onHeard(text, "voice");
}

/* ---------- understanding ---------- */

async function understand(text, via) {
  const local = detectIntent(text, S.family, S.intents);
  let res = { ...local, source: "rules" };
  // The server runs the same rules; only when they find nothing can it add Claude. So ask it
  // only then, and keep slots from this browser's family (the server only knows the demo family).
  if (S.info?.claude && !local.intent) {
    const srv = await apiPost("api/intent", { text: redactText(text), lang: spokenLang(S.lang) }, 6000);
    if (srv?.intent && srv.source === "claude") {
      const it = intentDef(srv.intent);
      const c = S.family.contacts.find((x) => x.id === srv.slots?.contact_id);
      const p = S.family.places.find((x) => x.id === srv.slots?.place_id);
      const req = it?.requires ?? [];
      let slots = {};
      if (req.includes("contact")) slots = { ...slots, ...contactSlots(c) };
      if (req.includes("place")) slots = { ...slots, ...placeSlots(p) };
      if (it?.slots_from === "helper") slots = contactSlots(S.family.contacts.find((x) => x.id === S.family.helper_contact_id));
      const missing = req.filter((r) => (r === "contact" ? !c : !p));
      res = { intent: srv.intent, slots, confidence: srv.confidence ?? 0.5, missing, source: "claude" };
    }
  }
  S.understood = { text, via, ...res };
  renderUnderstood();
  return res;
}

async function onHeard(raw, via = "voice") {
  const text = String(raw ?? "").trim();
  if (text) addHeard("you", text, via);
  const quick = text ? detectIntent(text, S.family, S.intents) : { intent: null };
  if (quick.intent === "stop") return stopAll();
  if (quick.intent === "repeat") return repeat();
  if (quick.intent === "help") return runHelp();
  if (S.mode === "reminder") return reminderVoice(text);
  if (!text) {
    if (S.mode === "pick") return askPick(true);
    // A ring is live: never cover it with the task tray, just say the step again.
    if ((S.mode === "guiding" || S.mode === "prestep") && S.lastLine) return say(S.lastLine, { log: false });
    await say(tl("heardNothing"));
    return showTray("tasks");
  }

  // "नहीं" while Saathi is saying what it is about to do cancels it, like रुको. A sentence that
  // is a different request ("internet nahi chal raha") starts that request instead.
  if (S.mode === "announce" && isNo(text) && (!quick.intent || quick.intent === S.pending?.intent)) return stopAll();
  if (S.mode === "pick") {
    const kind = S.pending.missing[0];
    const entry = matchEntry(text, kind === "contact" ? S.family.contacts : S.family.places);
    if (entry) return pickEntry(entry);
    if (!quick.intent || quick.intent === S.pending.intent) return askPick(true);
  }
  const res = await understand(text, via);
  return handleIntent(res);
}

function handleIntent(res) {
  const id = res?.intent;
  if (!id) { notUnderstood(); return; }
  if (id === "stop") return stopAll();
  if (id === "repeat") return repeat();
  if (id === "help") return runHelp();
  if (id === "reminders") return tellReminders();
  const def = intentDef(id);
  if (def?.diagnose) return diagnose(def.diagnose);
  const recipe = S.recipes[def?.recipe];
  if (!recipe) { notUnderstood(); return; }
  quietStop();
  S.pending = { intent: id, recipe, slots: enrichSlots(res.slots ?? {}), missing: [...(res.missing ?? [])] };
  if (S.pending.missing.length) return askPick(false);
  return announce();
}

/* ---------- complaints: find the cause on the phone, then offer its fix ---------- */

/** Three-language line built from catalogue parts (each {hi, en, hl}). */
const joinLine = (...parts) => line((l) => parts.map((p) => pick(p, l)).join(" "));

/**
 * A complaint ("awaaz nahi aa rahi"): check the phone's settings for this symptom's causes, in
 * order. A cause counts only if the phone really is in that state. Offer the first one's fix; after
 * that fix, `afterFix` checks again and offers the next. `again` marks that follow-up check.
 */
async function diagnose(symptomId, again = false) {
  const cat = S.diagnoses;
  quietStop();
  const causes = findCauses(symptomId, phone.state, cat);
  if (S.understood) { S.understood.cause = causes[0]?.id ?? "none"; renderUnderstood(); }
  if (!causes.length) {
    if (again) return; // the last fix was the whole problem; its done line has been said
    S.sticky = true;
    await say(joinLine(cat.symptoms[symptomId].none));
    return;
  }
  const cause = causes[0];
  const recipe = S.recipes[cause.recipe];
  const intent = S.intents.intents.find((i) => i.recipe === cause.recipe)?.id ?? cause.recipe;
  S.diagSymptom = symptomId;
  S.pending = { intent, recipe, slots: {}, missing: [] };
  const act = recipe.mode === "do" ? cat.act_do : cat.act_guide;
  return announce(again ? joinLine(cat.next, cause.explain, act) : joinLine(cause.explain, act));
}

/** After a fix that came from a complaint, look for a second cause of the same complaint. */
function afterFix() {
  const sym = S.diagSymptom;
  S.diagSymptom = null;
  if (sym && S.mode === "idle" && !S.session && !S.reminder) return diagnose(sym, true);
}

async function notUnderstood() {
  quietStop();
  showTray("tasks");
  await say(tl("notUnderstood"));
}

/** Narrow layouts stack the panel under the phone: bring the phone back into view. */
const stacked = () => window.matchMedia("(max-width: 1023px)").matches;
function showPhone() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("device").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/** A task button: same path as speech. */
function chooseTask(intentId) {
  const def = intentDef(intentId);
  const res = { intent: intentId, slots: {}, confidence: 1, missing: [...(def?.requires ?? [])], source: "button" };
  S.understood = { text: pick(S.recipes[def.recipe].title, S.lang), via: "button", ...res };
  renderUnderstood();
  handleIntent(res);
}

/* ---------- asking ---------- */

async function askPick(again) {
  S.mode = "pick";
  const kind = S.pending.missing[0];
  showTray(kind === "contact" ? "contacts" : "places");
  const key = kind === "contact" ? (again ? "pickAgainContact" : "askContact") : (again ? "pickAgainPlace" : "askPlace");
  const ok = await say(tl(key));
  if (ok && S.mode === "pick") autoListen();
}

function pickEntry(entry) {
  stopEars();
  const kind = S.pending.missing.shift();
  Object.assign(S.pending.slots, kind === "contact" ? contactSlots(entry) : placeSlots(entry));
  if (S.understood) { S.understood.slots = { ...S.pending.slots }; S.understood.missing = [...S.pending.missing]; renderUnderstood(); }
  if (S.pending.missing.length) return askPick(false);
  return announce();
}

/**
 * No yes/no question: say what is about to happen ("राहुल बेटा को फ़ोन लगा रहा हूँ।"), then
 * do it. रुको or "नहीं" while the line is spoken cancels it; a reminder that cuts in resumes it
 * afterwards. "Already done" and money screens skip the announcement and say so directly.
 */
async function announce(lineObj) {
  const mine = S.pending;
  stopEars();
  hideTray();
  const trial = nextAction(createSession(mine.recipe, mine.slots, S.lang), snap());
  if (trial.type === "done" || trial.type === "blocked") return startTask();
  S.mode = "announce";
  await say(lineObj ?? recipeLine(mine.recipe.announce, mine.slots));
  if (S.pending === mine && S.mode === "announce") startTask();
}

/** A "do" task Saathi carries out itself; anything else is guided step by step. */
function startTask() {
  if (S.pending?.recipe?.mode === "do") return doTask();
  beginGuide();
}

/**
 * Do it for them, but only what Android lets any app do through a system API (torch, volume,
 * ringer mode, placing a call). The engine still decides first: a money or password screen is
 * blocked, and a task that is already done says so. Nothing here taps another app's control.
 */
async function doTask() {
  const { recipe, slots } = S.pending;
  S.pending = null;
  clearStamp();
  const trial = nextAction(createSession(recipe, slots, S.lang), snap());
  S.lastAction = trial;
  if (trial.type === "blocked") {
    renderUnderstood();
    S.holdReminders = false;
    S.mode = S.reminder ? "reminder" : "idle";
    S.sticky = true;
    helpAttention(true);
    await say(trial);
    return;
  }
  if (trial.type === "done") { // already done: "पहले से"
    renderUnderstood();
    S.holdReminders = false;
    S.mode = S.reminder ? "reminder" : "idle";
    showStamp();
    await say(trial);
    return;
  }
  if (recipe.do.set) phone.system(recipe.do.set);
  if (recipe.do.call) phone.startCall(fill(recipe.do.call, slots));
  S.saathiDid++;
  $("did-saathi").textContent = String(S.saathiDid);
  S.lastAction = { type: "did", target: recipe.do.call ? `call:${fill(recipe.do.call, slots)}` : Object.keys(recipe.do.set).join(",") };
  renderUnderstood();
  S.holdReminders = false;
  S.mode = S.reminder ? "reminder" : "idle";
  overlay.clear();
  showStamp();
  const ok = await say(recipeLine(recipe.done, slots));
  if (ok) await afterFix();
}

/* ---------- guiding ---------- */

function snap() { return snapshot(phone.root, phone.state); }

function beginGuide() {
  const { recipe, slots } = S.pending;
  S.pending = null;
  S.start = { recipe, slots };
  clearStamp();
  // If the phone is somewhere else, first bring the user to the home screen (unless the task is
  // already done, or this is a money screen, which the engine handles itself).
  const trial = nextAction(createSession(recipe, slots, S.lang), snap());
  if (trial.type === "mismatch" && phone.screen !== recipe.steps[0].screen) {
    renderMarks({ total: recipe.steps.length, done: 0 });
    if (S.reminder) { S.beforeReminder = "prestep"; return; } // resumes after ले ली / बाद में
    S.mode = "prestep";
    overlay.show("nav.home");
    say(tl("homeFirst"));
    return;
  }
  startSession();
}

function startSession() {
  if (!S.start) return;
  const { recipe, slots } = S.start;
  S.start = null;
  S.session = createSession(recipe, slots, S.lang);
  S.lastStepId = null;
  if (S.reminder) { S.beforeReminder = "guiding"; return; } // advance() runs when it closes
  S.mode = "guiding";
  advance();
}

async function advance() {
  const sess = S.session;
  if (!sess || sess.status !== "running" || S.mode === "reminder") return;
  const a = nextAction(sess, snap());
  S.lastAction = a;
  renderUnderstood();
  if (a.type === "guide") {
    overlay.show(a.target);
    renderMarks({ total: sess.recipe.steps.length, done: sess.index });
    if (a.stepId === S.lastStepId) return;
    S.lastStepId = a.stepId;
    if (a.final) {
      // The last step has no tap to wait for: the task is done now, whatever happens to the
      // speech. The ring stays on the target while its line is read; the done line is best-effort.
      sess.status = "done";
      renderMarks({ total: sess.recipe.steps.length, done: sess.recipe.steps.length });
      endSession();
      showStamp();
      const seq = ++S.guideSeq;
      const ok = await say(a);
      if (ok && seq === S.guideSeq) await say(recipeLine(sess.recipe.done, sess.slots));
      return;
    }
    S.guideSeq++;
    await say(a);
    return;
  }
  S.guideSeq++;
  overlay.clear();
  if (a.type === "done") return finish(sess, a);
  endSession();
  S.sticky = true; // keep the card open until रुको or a dismiss
  helpAttention(true);
  await say(a);
}

async function finish(sess, line) {
  sess.status = "done";
  overlay.clear();
  renderMarks({ total: sess.recipe.steps.length, done: sess.recipe.steps.length });
  endSession();
  showStamp();
  const ok = await say(line);
  if (ok) await afterFix();
}

function endSession() {
  S.session = null;
  S.lastStepId = null;
  S.holdReminders = false;
  if (S.mode !== "reminder") S.mode = "idle";
}

/** Cancel speech, listening, a pending question and any guide, without a word. */
function quietStop() {
  speech.cancelSpeech();
  speech.abortListening();
  S.listenSeq++;
  S.guideSeq++;
  setMic(false);
  overlay.clear();
  hideTray();
  helpAttention(false);
  S.pending = null;
  S.diagSymptom = null;
  S.start = null;
  S.beforeReminder = null;
  S.holdReminders = false;
  S.sticky = false;
  if (S.session) endSession();
  S.mode = S.reminder ? "reminder" : "idle";
}

function stopAll() {
  quietStop();
  S.sticky = false;
  maybeFold(1500);
  setCaption(t("stopped"));
  $("caption-live").textContent = t("stopped");
}

async function repeat() {
  if (!S.lastLine) { setCaption(t("nothingToRepeat")); return; }
  speech.abortListening();
  if (overlay.visible) overlay.restamp();
  const mode = S.mode;
  const ok = await say(S.lastLine, { log: false });
  if (ok && (mode === "pick" || mode === "reminder") && S.mode === mode) autoListen();
}

async function runHelp() {
  // मदद beats a reminder: close the card (its entry stays "shown", so it comes back after the
  // call), and hold reminders until the call has been guided.
  if (S.reminder) { S.reminder = null; $("reminder").hidden = true; }
  quietStop();
  S.holdReminders = true;
  addEvent(t("evHelp"));
  apiPost("api/help", { reason: "madad" }, 4000); // demo only; failure is fine
  const c = S.family.contacts.find((x) => x.id === S.family.helper_contact_id);
  if (!c) { S.holdReminders = false; await say(tl("noHelper")); return; }
  S.understood = { text: t("help"), via: "button", intent: "help", slots: contactSlots(c), missing: [], source: "button" };
  renderUnderstood();
  const mine = { intent: "call_family", recipe: S.recipes.call_family, slots: contactSlots(c), missing: [] };
  S.pending = mine;
  S.holdReminders = true;
  await say(tl("helpStart", contactSlots(c)));
  // Start even if the line was cut short; only रुको (which clears pending) cancels the call.
  if (S.pending === mine) startTask();
}

function helpAttention(on) { $("btn-help").classList.toggle("is-attention", on); }

function onPhoneChange() {
  if (S.mode === "prestep") {
    if (phone.screen === "home") { overlay.clear(); startSession(); }
    else overlay.show("nav.home");
    return;
  }
  if (S.session) { advance(); return; }
  if (S.mode === "idle") {
    overlay.clear();
    const sensitive = snap().sensitive;
    if (sensitive) {
      // Speak the block once per entry into the screen, not on every snapshot.
      if (!S.blockedSpoken) { S.blockedSpoken = true; say(tl("blockedIdle")); }
    } else {
      S.blockedSpoken = false;
      if ($("caption").textContent.trim() === t("blockedIdle").trim()) setCaption(idleLine());
    }
  }
}

function onUserTap() {
  S.userTaps++;
  $("tap-user").textContent = String(S.userTaps);
}

/* ---------- reminders ---------- */

/** Reminder slots per language: the name exactly as entered, the time in that language. */
const medSlots = (e) => (lang) => ({ name: e?.name ?? "", time: timeLabel(e?.time ?? "", lang) });

function persistLog() { store(KEYS.medlog, S.medlog); }

function checkReminders() {
  const n = now();
  S.medlog = R.pruneLog(S.medlog, n);
  for (const e of S.medlog) {
    if (R.shouldAlertFamily(e, S.family.consent_alert_family, n)) {
      S.medlog = R.upsert(S.medlog, { ...e, alerted: true });
      addEvent(`${t("evFamily")} · ${e.name}`);
    }
  }
  if (S.reminder) S.reminder = S.medlog.find((e) => e.key === S.reminder.key) ?? S.reminder;
  persistLog();
  if (S.reminder) return;
  if (S.holdReminders && (S.session || S.start || S.pending || S.mode === "prestep")) return;
  S.holdReminders = false;
  const due = R.dueReminders(S.family.medicines, S.medlog, n, S.since);
  if (due.length) showReminder(due[0]);
}

async function showReminder(entry) {
  const shown = R.markShown(entry, now());
  S.medlog = R.upsert(S.medlog, shown);
  persistLog();
  S.reminder = shown;
  S.beforeReminder = S.mode === "reminder" ? null : S.mode;
  speech.cancelSpeech();
  speech.abortListening();
  S.guideSeq++;
  overlay.clear();
  $("tray").hidden = true;
  S.mode = "reminder";
  const m = medSlots(shown);
  const box = $("reminder");
  box.replaceChildren(h("div", { class: "rem-card" },
    h("span", { class: "rem-mark", "aria-hidden": "true" }, icon("bell")),
    h("h2", { class: "rem-name", id: "rem-title" }, shown.name),
    h("p", { class: "rem-time" }, `${m(S.lang).time} · ${t("medTitle")}`),
    h("div", { class: "rem-actions" },
      h("button", { type: "button", class: "rem-btn is-taken", id: "rem-taken", onclick: () => answerReminder("taken") }, icon("check"), t("taken")),
      h("button", { type: "button", class: "rem-btn", id: "rem-later", onclick: () => answerReminder("later") }, icon("clock"), t("later")),
      // The takeover covers the card, so मदद stays reachable here.
      h("button", { type: "button", class: "rem-btn is-help", id: "rem-help", onclick: () => runHelp() }, icon("help"), t("help"))),
    h("p", { class: "rem-demo" }, t("medDemo"))));
  box.hidden = false;
  $("rem-taken").focus({ preventScroll: true });
  const ok = await say(tl("medSay", m));
  if (ok && S.mode === "reminder") autoListen();
}

async function answerReminder(kind) {
  if (!S.reminder) return;
  stopEars();
  const n = now();
  const e = kind === "taken" ? R.markTaken(S.reminder, n) : R.snooze(S.reminder, n);
  S.medlog = R.upsert(S.medlog, e);
  persistLog();
  addEvent(`${kind === "taken" ? t("evTaken") : t("evLater")} · ${e.name}`);
  S.reminder = null;
  $("reminder").hidden = true;
  speech.abortListening();
  S.mode = modeAfterReminder(S.beforeReminder, { pending: S.pending, start: S.start, session: S.session });
  S.beforeReminder = null;
  if (S.mode === "idle") { S.pending = null; S.start = null; }
  if (S.mode === "pick") showTray(S.pending.missing[0] === "contact" ? "contacts" : "places");
  await say(kind === "taken" ? tl("takenSay") : tl("laterSay"));
  if (S.mode === "announce" && S.pending) startTask();
  else if (S.mode === "guiding" && S.session) { S.lastStepId = null; advance(); }
  else if (S.mode === "prestep") {
    if (phone.screen === "home") startSession();
    else { overlay.show("nav.home"); say(tl("homeFirst")); }
  }
  checkReminders();
}

function reminderVoice(text) {
  const r = reminderReply(text);
  if (r) return answerReminder(r);
  return say(tl("medSay", medSlots(S.reminder)));
}

function runReminderNow() {
  const med = S.family.medicines[0];
  if (!med) { say(tl("noMeds")); return; }
  if (S.reminder) return;
  const n = now();
  const d = new Date(n);
  const hhmm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  showReminder({ key: `${med.id}@demo-${n}`, med_id: med.id, name: med.name, time: hhmm, due: n });
}

function tellReminders() {
  quietStop();
  const next = R.nextScheduled(S.family.medicines, now());
  say(next ? tl("nextMed", (l) => ({ name: next.name, time: timeLabel(next.time, l) })) : tl("noMeds"));
}

/* ---------- tray: yes/no, name plates, places, task buttons ---------- */

/** A name plate: shows the name in the UI language, picks the family entry itself. */
function plate(c, entry = c) {
  return h("button", { type: "button", class: "plate", onclick: () => { addHeard("you", c.name, "tap"); pickEntry(entry); } },
    h("span", { class: "plate-initial", "aria-hidden": "true" }, initialOf(c.name)),
    h("span", { class: "plate-name" }, baseName(c.name)),
    c.relation ? h("span", { class: "plate-rel" }, c.relation) : null);
}

function placePlate(p, entry = p) {
  return h("button", { type: "button", class: "plate is-place", onclick: () => { addHeard("you", p.name, "tap"); pickEntry(entry); } },
    h("span", { class: "plate-initial", "aria-hidden": "true" }, icon("pin")),
    h("span", { class: "plate-text" }, h("span", { class: "plate-name" }, p.name), h("span", { class: "plate-rel" }, p.address)));
}

function taskButtons(cls) {
  return S.order.map((id) => {
    const intent = S.intents.intents.find((i) => i.recipe === id)?.id ?? id;
    return h("button", { type: "button", class: cls, onclick: () => chooseTask(intent) },
      icon(TASK_ICONS[id] ?? "help"), h("span", {}, pick(S.recipes[id].title, S.lang)));
  });
}

function typedForm() {
  const input = h("input", { type: "text", id: "tray-input", name: "q", autocomplete: "off", "aria-label": t("typeLabel"), placeholder: t("typePlaceholder"), lang: htmlLang() });
  const form = h("form", { class: "tray-typed" }, input, h("button", { type: "submit" }, t("send")));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = new FormData(form).get("q") ?? "";
    form.reset();
    if (String(q).trim()) { hideTray(); onHeard(String(q), "typed"); }
  });
  return form;
}

function showTray(kind) {
  const tray = $("tray");
  let body;
  if (kind === "contacts") {
    body = h("div", { class: "tray-plates" }, localizeFamily(S.family, S.lang).contacts.map((c) => plate(c, S.family.contacts.find((x) => x.id === c.id))));
  } else if (kind === "places") {
    body = h("div", { class: "tray-plates" }, localizeFamily(S.family, S.lang).places.map((p) => placePlate(p, S.family.places.find((x) => x.id === p.id))));
  } else {
    const typed = kind === "typed" || !speech.canListen();
    body = h("div", { class: "tray-tasks-wrap" },
      typed && !S.selftest ? h("p", { class: "tray-note" }, speech.capabilities().stt === "typed" ? t("noSpeech") : t("typeLabel")) : null,
      typed ? typedForm() : null,
      h("div", { class: "tray-tasks", role: "group", "aria-label": t("tasksLabel") }, taskButtons("task")));
  }
  tray.setAttribute("aria-label", kind === "contacts" ? t("askContact") : kind === "places" ? t("askPlace") : t("tasksLabel"));
  tray.dataset.kind = kind;
  tray.replaceChildren(body);
  tray.hidden = false;
  $("phone-area").classList.add("has-scrim");
  $("card").classList.add("is-picker");
  openCard();
  ui?.dock();
}

function hideTray() {
  $("tray").hidden = true;
  $("tray").replaceChildren();
  $("phone-area").classList.remove("has-scrim");
  $("card").classList.remove("is-picker");
  ui?.dock();
}

/* ---------- step marks and done stamp ---------- */

function renderMarks({ total, done }) {
  const ol = $("marks");
  ol.setAttribute("aria-label", t("stepOf", { n: Math.min(done + 1, total), total }));
  ol.replaceChildren(...Array.from({ length: total }, (_, i) => {
    const state = i < done ? "is-done" : i === done ? "is-now" : "is-todo";
    return h("li", { class: `mark ${state}` }, i < done ? icon("check") : null);
  }));
}

/** The done postmark: a double ring with "साथी · time" set round the arc and the word in the middle. */
function postmark(word, legend) {
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, text) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text != null) n.textContent = text;
    return n;
  };
  const svg = el("svg", { viewBox: "0 0 120 120", "aria-hidden": "true", class: "pm-svg" });
  const id = `pm-arc-${Math.random().toString(36).slice(2, 8)}`;
  svg.append(
    el("circle", { cx: 60, cy: 60, r: 56, class: "pm-line is-thick" }),
    el("circle", { cx: 60, cy: 60, r: 50.5, class: "pm-line" }),
    el("circle", { cx: 60, cy: 60, r: 31, class: "pm-line" }),
    el("path", { id, d: "M 19 60 A 41 41 0 1 1 101 60", fill: "none" }),
  );
  const arc = el("text", { class: "pm-legend" });
  arc.append(el("textPath", { href: `#${id}`, startOffset: "50%", "text-anchor": "middle" }, legend));
  svg.append(arc, el("text", { x: 60, y: 67, class: "pm-word", "text-anchor": "middle" }, word));
  return svg;
}

function showStamp() {
  const s = stampEl();
  const time = new Date(now()).toLocaleTimeString(localeOf(S.lang), { hour: "numeric", minute: "2-digit" });
  s.replaceChildren(postmark(t("doneStamp"), `${t("saathi")} · ${time}`));
  s.setAttribute("aria-label", t("doneStamp"));
  s.hidden = false;
  const cap = $("caption");
  if (s.parentNode !== cap) cap.prepend(s);
  s.classList.remove("is-stamping");
  void s.offsetWidth;
  s.classList.add("is-stamping");
  // Re-inserting the node on the next caption must not replay the stamp-in.
  setTimeout(() => s.classList.remove("is-stamping"), 400);
}
function clearStamp() { stampEl().hidden = true; stampEl().remove(); }

/* ---------- demo panel ---------- */

function addHeard(who, text, via = "voice") {
  // The panel never shows a phone number, code or email the user said.
  S.heard.push({ who, text: who === "you" ? redactText(text) : text, via, at: new Date() });
  if (S.heard.length > 40) S.heard.shift();
  renderHeard();
}

function renderHeard() {
  const ol = $("p-heard");
  if (!S.heard.length) { ol.replaceChildren(h("li", { class: "p-empty" }, t("heardEmpty"))); return; }
  ol.replaceChildren(...S.heard.slice(-14).map((e) => h("li", { class: `p-line is-${e.who}` },
    h("span", { class: "p-who" }, e.who === "you" ? `${t("you")}${e.via === "typed" ? ` · ${t("typed")}` : e.via === "tap" ? " · tap" : ""}` : t("saathi")),
    h("span", { class: "p-said" }, e.text))));
  ol.scrollTop = ol.scrollHeight;
}

function renderUnderstood() {
  const dl = $("p-understood");
  const u = S.understood;
  if (!u) { dl.replaceChildren(h("div", { class: "p-empty" }, t("understoodEmpty"))); return; }
  const def = intentDef(u.intent);
  const title = def?.recipe ? pick(S.recipes[def.recipe].title, S.lang) : u.intent ?? "—";
  const shownSlots = slotsFor(u.slots ?? {}, S.lang);
  const slotText = [shownSlots.contact_name, shownSlots.place_name].filter(Boolean).join(" · ") || (u.missing?.length ? `— (${u.missing.join(", ")}?)` : "—");
  const src = u.source === "claude" ? t("claude") : u.source === "button" ? t("srcButton") : t("rules");
  const a = S.lastAction;
  const row = (k, v, mono) => h("div", { class: "p-fact" }, h("dt", {}, k), h("dd", { class: mono ? "is-code" : "" }, v));
  dl.replaceChildren(
    row(t("intent"), u.intent ? `${title}` : t("notUnderstoodShort")),
    row("id", u.intent ?? "null", true),
    row(t("slots"), slotText),
    row(t("source"), src),
    row(t("confidence"), typeof u.confidence === "number" ? u.confidence.toFixed(2) : "—", true),
    ...(u.cause ? [row(t("cause"), u.cause, true)] : []),
    ...(a ? [row(t("engine"), `${a.type}${a.target ? ` → ${a.target}` : ""}`, true)] : []));
}

/** The Services list is for judges and developers: always English, whatever the UI language. */
function renderProviders() {
  const dl = $("p-providers");
  const c = S.caps ?? {};
  const t = (k) => STR.en[k];
  const keyNote = (has) => (has ? "" : ` (${t("keyNotSet")})`);
  const sttName = c.stt === "sarvam" ? "Sarvam" : c.stt === "web" ? "Chrome Web Speech" : t("sttTyped");
  const ttsName = c.tts === "sarvam" ? "Sarvam" : c.tts === "web" ? `Web Speech${c.hindiVoice ? " hi-IN" : ""}` : t("ttsCaptions");
  const row = (k, v) => h("div", { class: "p-fact" }, h("dt", {}, k), h("dd", {}, v));
  dl.replaceChildren(
    row(t("server"), S.info ? `${t("serverOn")} · v${S.info.version ?? "?"}` : t("serverOff")),
    row(t("speechIn"), S.info ? `${sttName}${c.stt === "sarvam" ? "" : ` · Sarvam${keyNote(S.info.sarvam)}`}` : sttName),
    row(t("speechOut"), ttsName),
    row(t("intentProvider"), S.info ? `${t("rules")} · Claude${S.info.claude ? ` (${S.info.model ?? "on"})` : keyNote(false)}` : `${t("rules")} (${t("inBrowser")})`));
}

function addEvent(text) {
  S.events.push({ text, at: new Date() });
  renderEvents();
}

function renderEvents() {
  const ol = $("p-events");
  if (!S.events.length) { ol.replaceChildren(h("li", { class: "p-empty" }, t("eventsEmpty"))); return; }
  ol.replaceChildren(...S.events.slice(-10).map((e) => h("li", { class: "p-line" },
    h("span", { class: "p-who is-time" }, e.at.toLocaleTimeString(localeOf(S.lang), { hour: "numeric", minute: "2-digit" })),
    h("span", { class: "p-said" }, e.text))));
}

function renderClock() {
  const p = $("p-clock");
  const mins = Math.round(S.clockOffset / 60000);
  p.hidden = mins === 0;
  p.textContent = t("clockAhead", { n: mins });
}

function renderPanelTasks() {
  $("p-tasks").replaceChildren(...taskButtons("p-task"));
  $("p-tasks").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { if (stacked()) showPhone(); }));
}

/** Sample lines for the demo (shared/samples.json): what to say, and what each one shows.
 *  Tapping one sends it as typed text, through the same path as the typed box. */
function renderSamples() {
  const kindKey = { do: "kindDo", guide: "kindGuide", complaint: "kindComplaint", help: "kindHelp" };
  $("p-samples").replaceChildren(...S.samples.map((s) => h("li", {},
    h("button", { type: "button", class: `p-sample is-${s.kind}`, "data-sample": s.id, lang: htmlLang(), onclick: () => {
      hideTray();
      onHeard(pick(s.say, S.lang), "typed");
      if (stacked()) showPhone();
    } },
    h("span", { class: "p-sample-say" }, pick(s.say, S.lang)),
    h("span", { class: "p-sample-meta" }, h("span", { class: "p-kind" }, t(kindKey[s.kind])), h("span", {}, pick(s.shows, S.lang)))))));
}

function renderSetupView(status = "") {
  renderSetup($("view-setup"), S.family, {
    lang: S.lang,
    status,
    onSave(f) {
      S.family = normalizeFamily(f, S.demoFamily);
      const ok = store(KEYS.family, S.family);
      store(KEYS.meds, S.family.medicines);
      if (S.family.language !== S.lang) {
        // Re-render in the new language, keeping the "saved" line.
        applyLang(S.family.language, { keepSetupStatus: true });
        renderSetupView(setupMessage(S.lang, ok ? "saved" : "savedNoStore"));
        return undefined;
      }
      phone.render();
      renderPanelTasks();
  renderSamples();
      return ok;
    },
    onRestore() {
      unstore(KEYS.family);
      unstore(KEYS.meds);
      S.family = normalizeFamily(null, S.demoFamily);
      applyLang(S.family.language, { keepSetupStatus: true });
      renderSetupView(setupMessage(S.lang, "restored"));
    },
  });
}

function selectTab(which) {
  const demo = which === "demo";
  $("tab-demo").setAttribute("aria-selected", String(demo));
  $("tab-setup").setAttribute("aria-selected", String(!demo));
  $("tab-demo").tabIndex = demo ? 0 : -1;
  $("tab-setup").tabIndex = demo ? -1 : 0;
  $("view-demo").hidden = !demo;
  $("view-setup").hidden = demo;
}

const idleLine = () => (speech.canListen() || !S.caps ? t("idle") : t("idleTyped"));

/** BCP 47 tag for the page: Hinglish is Hindi in Latin script. */
const htmlLang = () => (S.lang === "hl" ? "hi-Latn" : S.lang);

function applyStatic() {
  document.documentElement.lang = htmlLang();
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  $("device").setAttribute("aria-label", t("demoPhone"));
  $("card").setAttribute("aria-label", t("saathi"));
  for (const l of ["hi", "hl", "en"]) $(`lang-${l}`).setAttribute("aria-pressed", String(S.lang === l));
  $("p-typed-input").setAttribute("placeholder", t("typePlaceholder"));
  $("p-typed-input").setAttribute("lang", htmlLang());
}

function applyLang(lang, { keepSetupStatus = false } = {}) {
  S.lang = ["en", "hl"].includes(lang) ? lang : "hi";
  if (S.family.language !== S.lang) { S.family.language = S.lang; store(KEYS.family, S.family); }
  applyStatic();
  phone.render();
  renderPanelTasks();
  renderSamples();
  renderHeard();
  renderUnderstood();
  renderProviders();
  renderEvents();
  renderClock();
  if (!keepSetupStatus) renderSetupView();
  if (S.mode === "idle" && !S.session) setCaption(idleLine());
  if (!$("tray").hidden) showTray($("tray").dataset.kind);
}

function resetDemo() {
  quietStop();
  if (S.reminder) { S.reminder = null; $("reminder").hidden = true; }
  S.mode = "idle";
  S.userTaps = 0;
  S.saathiDid = 0;
  $("did-saathi").textContent = "0";
  $("tap-user").textContent = "0";
  S.heard = [];
  S.events = [];
  S.understood = null;
  S.lastAction = null;
  S.lastLine = null;
  S.clockOffset = 0;
  S.medlog = [];
  persistLog();
  $("marks").replaceChildren();
  clearStamp();
  phone.reset();
  renderHeard();
  renderUnderstood();
  renderEvents();
  renderClock();
  setCaption(idleLine());
}

/* ---------- wiring ---------- */

function wire() {
  document.querySelectorAll("[data-icon]").forEach((el) => el.replaceChildren(icon(el.dataset.icon)));
  $("btn-stop").addEventListener("click", stopAll);
  $("btn-repeat").addEventListener("click", repeat);
  $("btn-help").addEventListener("click", runHelp);
  $("btn-mic").addEventListener("click", micPress);
  $("phone-area").addEventListener("pointerdown", onOutsidePointer, true);
  $("p-typed").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("p-typed-input");
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    e.currentTarget.reset();
    if (q) { hideTray(); onHeard(q, "typed"); }
    if (stacked()) showPhone(); else input.focus();
  });
  $("tab-demo").addEventListener("click", () => selectTab("demo"));
  $("tab-setup").addEventListener("click", () => selectTab("setup"));
  for (const tab of [$("tab-demo"), $("tab-setup")]) {
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const next = tab.id === "tab-demo" ? "setup" : "demo";
      selectTab(next);
      $(`tab-${next}`).focus();
    });
  }
  for (const l of ["hi", "hl", "en"]) $(`lang-${l}`).addEventListener("click", () => applyLang(l));
  $("ctl-reset").addEventListener("click", resetDemo);
  $("ctl-setup").addEventListener("click", () => {
    selectTab("setup");
    $("tab-setup").focus({ preventScroll: true });
    $("view-setup").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("ctl-reminder").addEventListener("click", runReminderNow);
  $("ctl-skip").addEventListener("click", () => { S.clockOffset += 30 * 60000; renderClock(); checkReminders(); });
}

async function boot() {
  S.selftest = location.hash === "#selftest";
  if (S.selftest) speech.configure({ muted: true, timeScale: 0.01 });
  const [intents, demoFamily, index] = await Promise.all([
    loadShared("intents.json"), loadShared("demo-family.json"), loadShared("recipes/index.json"),
  ]);
  S.diagnoses = await loadShared("diagnoses.json");
  S.samples = (await loadShared("samples.json"))?.samples ?? [];
  const recipes = await Promise.all(index.recipes.map((r) => loadShared(`recipes/${r.file}`)));
  recipes.forEach((r) => { S.recipes[r.id] = r; });
  S.order = index.recipes.map((r) => r.id);
  S.intents = intents;
  S.demoFamily = demoFamily;
  S.family = normalizeFamily(S.selftest ? null : load(KEYS.family, null), demoFamily);
  // Reminders read "saathi.meds" (written by family setup); the family copy is the fallback.
  const meds = S.selftest ? null : load(KEYS.meds, null);
  if (Array.isArray(meds)) S.family.medicines = normalizeFamily({ ...S.family, medicines: meds }, demoFamily).medicines;
  S.lang = S.family.language;
  S.medlog = S.selftest ? [] : load(KEYS.medlog, []);
  S.since = Number(load(KEYS.since, 0)) || Date.now();
  store(KEYS.since, S.since);
  if (!Array.isArray(S.medlog)) S.medlog = [];

  phone = createPhone($("phone"), { getFamily: () => S.family, getLang: () => S.lang, onChange: onPhoneChange, onTap: onUserTap });
  overlay = createOverlay($("guide-layer"), $("phone"), { tagText: () => t("here") });
  // Every time the ring moves, the card and the bubble get out of its way.
  for (const m of ["show", "restamp", "refresh", "clear"]) {
    const raw = overlay[m];
    overlay[m] = (...args) => { const r = raw(...args); relayout(); return r; };
  }
  ui = createBubbleUI({ area: $("phone-area"), bubble: $("bubble"), card: $("card"), getAvoid: () => overlay.rect(), onTap: micPress });
  wire();
  setupRocker();
  applyStatic();
  phone.render();
  renderPanelTasks();
  renderSamples();
  renderHeard();
  renderUnderstood();
  renderEvents();
  renderSetupView();
  setCaption(t("idle"));
  S.caps = speech.initSpeech(null);
  renderProviders();

  S.info = await getInfo();
  S.caps = speech.initSpeech(S.info);
  renderProviders();
  setTimeout(renderProviders, 1500); // voices load late in Chrome
  if (S.mode === "idle") setCaption(idleLine());
  // First run: the greeting shows in the card for a moment, then folds into the bubble.
  if (!S.selftest && S.mode === "idle") { openCard(); maybeFold(3500); }

  if (S.selftest) {
    const { run } = await import("./selftest.js");
    run(controller);
  } else {
    checkReminders();
    setInterval(checkReminders, 15000);
  }
  document.body.dataset.ready = "true";
}

/** What the #selftest driver may use. It drives the user's side only. */
const controller = {
  S,
  get phone() { return phone; },
  get overlay() { return overlay; },
  stamped,
  onHeard,
  chooseTask,
  stopAll,
  resetDemo,
  runReminderNow,
  answerReminder,
  pickEntry,
  get ui() { return ui; },
  get rocker() { return rocker; },
  cardRect() {
    const c = $("card");
    return c.hidden ? null : { top: c.offsetTop, bottom: c.offsetTop + c.offsetHeight, left: c.offsetLeft, right: c.offsetLeft + c.offsetWidth };
  },
  intersects,
  onOutsidePointer,
  repeat,
  runHelp,
  checkReminders,
  applyLang,
};

boot().catch((err) => {
  document.body.dataset.selftest = location.hash === "#selftest" ? `fail:boot ${err?.message ?? err}` : "";
  setCaption(String(err?.message ?? err));
});
