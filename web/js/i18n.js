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
