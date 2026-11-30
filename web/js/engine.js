// Guide engine. Pure, no DOM. It only decides WHAT to point at and say; it never acts on the
// phone (see web/test/guide-only.test.js).
//
// Design decision, "read aloud" steps (cab flow steps 1, 6, 8): we do NOT model them as
// tap-free steps. Instead the text is folded into the adjacent step's `say` using
// {label:<element id>} placeholders that the engine fills from the snapshot element's label
// (fare is read in the Book step, driver details in the OTP reminder step). Step 1 is the
// recipe `confirm` line. Elements with role otp/password/pin are never used to fill text,
// and a point_only step never reads its own target. So the cab flow has 7 steps, not 9.
//
// A step with `"final": true` is the last thing to show: the guide action carries `final: true`
// and the app ends the session after speaking it (its `success` is {never:true}).
import { stripSensitive } from "./redact.js";
import { fill, pick } from "./i18n.js";

export const MISMATCH_SAY = "यह स्क्रीन अलग है। मैं यहाँ रुक रहा हूँ। मदद चाहिए तो मदद वाला बटन छुइए।";
export const BLOCKED_SAY = "यह पैसे या पासवर्ड वाली स्क्रीन है। यहाँ मैं मदद नहीं कर सकता। ज़रूरत हो तो परिवार को बुलाइए।";
const MISMATCH_SAY_EN = "This screen is different. I am stopping here. Tap the Help button if you need help.";
const BLOCKED_SAY_EN = "This is a money or password screen. I cannot help here. Call your family if needed.";

export function createSession(recipe, slots = {}, lang = "hi") {
  return { recipe, slots, lang, index: 0, status: "running" };
}

/** success / already matcher. Keys combine with AND; unknown keys (e.g. never) never match. */
export function matches(cond, snap) {
  if (!cond) return false;
  const keys = Object.keys(cond);
  if (!keys.length) return false;
  const state = snap.state ?? {};
  return keys.every((k) => {
    const v = cond[k];
    switch (k) {
      case "screen": return snap.screen === v;
      case "state": return Object.entries(v).every(([sk, sv]) => sk in state && state[sk] === sv);
      case "state_min": return Object.entries(v).every(([sk, sv]) => typeof state[sk] === "number" && state[sk] >= sv);
      case "element": return (snap.elements ?? []).some((e) => e.id === v);
      default: return false;
    }
  });
}

function slotMap(session, snap, step) {
  const map = { ...session.slots };
  for (const e of snap.elements) map[`label:${e.id}`] = e.label ?? "";
  // A point_only step never reads its own target.
  if (step?.point_only) delete map[`label:${fill(step.target, session.slots)}`];
  return map;
}

// Fill {label:id} from the snapshot. If any referenced label is missing (or was stripped as
// sensitive), use the step's say_fallback line instead (empty fill if the step has none).
function sayFor(session, snap, step) {
  const map = slotMap(session, snap, step);
  const text = pick(step.say, session.lang);
  const refs = [...text.matchAll(/\{(label:[\w.-]+)\}/g)].map((m) => m[1]);
  const missing = refs.some((k) => !map[k]);
  const line = missing && step.say_fallback ? pick(step.say_fallback, session.lang) : text;
  return fill(line, map);
}

function stop(session, type) {
  session.status = "stopped";
  const en = session.lang === "en";
  return { type, say: type === "blocked" ? (en ? BLOCKED_SAY_EN : BLOCKED_SAY) : (en ? MISMATCH_SAY_EN : MISMATCH_SAY) };
}

export function nextAction(session, snapshot) {
  const { recipe, lang } = session;
  if (session.status === "done") return { type: "done", say: fill(pick(recipe.done, lang), session.slots) };
  if (snapshot?.sensitive) return stop(session, "blocked");
  if (session.status === "stopped") return stop(session, "mismatch");

  const snap = stripSensitive(snapshot ?? {});
  const done = (say) => { session.status = "done"; return { type: "done", say: fill(say, session.slots) }; };

  if (session.index === 0 && recipe.already && matches(recipe.already.when, snap)) {
    return done(pick(recipe.already.say, lang));
  }
  while (session.index < recipe.steps.length && matches(recipe.steps[session.index].success, snap)) session.index++;
  if (session.index >= recipe.steps.length) return done(pick(recipe.done, lang));

  let step = recipe.steps[session.index];
  const prev = session.index > 0 ? recipe.steps[session.index - 1] : null;
  const onOwn = snap.screen === step.screen;
  const onPrev = !!prev && snap.screen === prev.screen;

  // Sensitive actions (Book, Send) need the exact control on screen, otherwise stop.
  // User went back to the previous step's screen: step back and guide that step again.
  if (!onOwn && onPrev) { session.index--; step = prev; }
  else if (!onOwn) return stop(session, "mismatch");
  const target = fill(step.target, session.slots);
  if (step.sensitive_action && !snap.elements.some((e) => e.id === target)) return stop(session, "mismatch");

  const action = {
    type: "guide",
    stepId: step.id,
    target,
    say: sayFor(session, snap, step),
    pointOnly: !!step.point_only,
  };
  if (step.final) action.final = true;
  return action;
}
