// Small pure text helpers for captions, name plates and slot picking. No DOM.
import { normalize } from "./intent.js";

/** Split a spoken line into sentences, keeping the end mark (। ? ! .). */
export function splitSentences(text) {
  const s = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!s) return [];
  const parts = s.match(/[^।?!.]+(?:[।?!.]+["”']?|$)/gu) ?? [s];
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** "राहुल (बेटा)" → "राहुल". */
export const baseName = (name) => String(name ?? "").replace(/\s*\([^)]*\)\s*/g, " ").trim();

/** First grapheme cluster, so "राहुल" → "रा", not a broken half letter. */
export function initialOf(name) {
  const s = baseName(name) || String(name ?? "").trim();
  if (!s) return "?";
  try {
    const seg = new Intl.Segmenter("hi", { granularity: "grapheme" });
    const first = seg.segment(s)[Symbol.iterator]().next().value;
    return first ? first.segment.toUpperCase() : s[0];
  } catch {
    return s[0].toUpperCase();
  }
}

/** "09:00" → "सुबह 9:00" / "9:00 am". */
export function timeLabel(hhmm, lang = "hi") {
  const [h, m] = String(hhmm).split(":").map(Number);
  if (Number.isNaN(h)) return String(hhmm);
  const mm = String(m || 0).padStart(2, "0");
  if (lang === "en") return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? "am" : "pm"}`;
  if (lang === "hl") {
    const partHl = h < 4 ? "raat" : h < 12 ? "subah" : h < 16 ? "dopahar" : h < 19 ? "shaam" : "raat";
    return `${partHl} ${((h + 11) % 12) + 1}:${mm}`;
  }
  const part = h < 4 ? "रात" : h < 12 ? "सुबह" : h < 16 ? "दोपहर" : h < 19 ? "शाम" : "रात";
  return `${part} ${((h + 11) % 12) + 1}:${mm}`;
}

const tokensOf = (s) => ` ${normalize(s)} `;

/** Find which entry (contact or place) a short reply names, e.g. "राहुल को" or "beti". Longest alias wins. */
export function matchEntry(text, entries) {
  const t = tokensOf(text);
  if (!t.trim()) return null;
  let best = null;
  for (const e of entries ?? []) {
    const names = [...(e.aliases ?? []), baseName(e.name), e.spoken_name, e.relation].filter(Boolean);
    for (const a of names) {
      const n = normalize(a);
      if (n && t.includes(` ${n} `) && (!best || n.length > best.len)) best = { e, len: n.length };
    }
  }
  return best ? best.e : null;
}

const TAKEN = ["ले ली", "ले लिया", "ले ली है", "le li", "le liya", "li", "ली", "taken", "took", "done", "हो गया", "ho gaya"];
const LATER = ["बाद में", "baad mein", "baad me", "bad me", "बाद", "baad", "later", "abhi nahi", "अभी नहीं", "रुक", "थोड़ी देर"];

const NEGATION = ["नहीं", "नही", "ना", "मत", "nahi", "nahin", "nai", "na", "no", "not", "mat", "didnt", "didn't"];

/** Reply to a medicine reminder: "taken", "later" or null. Any negation ("नहीं ली") is never taken. */
export function reminderReply(text) {
  const t = tokensOf(text);
  const has = (list) => list.some((w) => t.includes(` ${normalize(w)} `));
  if (has(NEGATION)) return "later";
  if (has(LATER)) return "later";
  if (has(TAKEN)) return "taken";
  return null;
}

/** The family as shown in one language: in Hinglish, Roman names (name_hl, …) where the family gave them. */
export function localizeFamily(family, lang) {
  if (lang !== "hl" || !family) return family;
  return {
    ...family,
    contacts: (family.contacts ?? []).map((c) => ({
      ...c, name: c.name_hl || c.name, relation: c.relation_hl || c.relation, spoken_name: c.spoken_name_hl || c.spoken_name,
    })),
    places: (family.places ?? []).map((p) => ({ ...p, name: p.name_hl || p.name, address: p.address_hl || p.address })),
  };
}

/** Locale for dates and times: Devanagari digits and words for hi, Roman for en and hl. */
export const localeOf = (lang) => (lang === "hi" ? "hi-IN" : "en-IN");
