// Tiny i18n helpers. Pure, no DOM.

/** Replace {key} placeholders (keys may contain "." and ":", e.g. {label:cab.fare}). Unknown keys become "". */
export function fill(str, slots = {}) {
  return String(str ?? "").replace(/\{([\w.:-]+)\}/g, (_, k) => (slots[k] == null ? "" : String(slots[k])));
}

/** Pick a language string from {hi, en}, falling back to hi. */
export function pick(obj, lang = "hi") {
  if (obj == null) return "";
  if (typeof obj === "string") return obj;
  return obj[lang] ?? obj.hi ?? "";
}

/** Roman Hinglish ("hl") is shown on screen but spoken from the Devanagari line: hi-IN voices
 * mangle Roman text, and Hinglish read aloud is Hindi anyway. */
export const spokenLang = (lang) => (lang === "hl" ? "hi" : lang);

/** Slots for one language: in Hinglish a key "x@hl" (e.g. "contact_spoken@hl") overrides "x". */
export function slotsFor(slots = {}, lang = "hi") {
  const out = { ...slots };
  if (lang === "hl") for (const [k, v] of Object.entries(slots)) if (k.endsWith("@hl") && v) out[k.slice(0, -3)] = v;
  return out;
}
