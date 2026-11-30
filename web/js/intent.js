// Keyword intent detection. Pure, no DOM. Mirrored in Python (backend) and pinned by
// shared/test-cases/intents.json, so keep the algorithm simple and deterministic.
//
// Scoring and tie rules (also written in shared/intents.json "_rules"; the Python port must follow):
//  1. score = sum of weights of distinct normalized keyword phrases found in the text, plus the
//     intent's slot_bonus for each slot (contact/place) found, only if a keyword already scored.
//  2. an intent with any `block` phrase present is disqualified (e.g. "आवाज़ कम करो" is not volume_up).
//  3. candidates need score >= threshold. Highest score wins.
//  4. TIE-BREAK: on equal score prefer the intent whose required slots are all found (or that
//     requires none). If still tied, the earlier intent in the file wins.

/** Spellings of "not" that speech engines and people use; one form each per script. */
const NEG = { nahin: "nahi", nhi: "nahi", nahee: "nahi", nai: "nahi", "नही": "नहीं" };

/** Lowercase, strip nukta and punctuation, collapse spaces, hां->हाँ, one spelling of नहीं, drop filler words. */
export function normalize(text, fillers = []) {
  let s = String(text ?? "").normalize("NFD").replace(/़/g, "").normalize("NFC").toLowerCase();
  s = s.replace(/[​-‍]/g, "").replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ");
  const drop = new Set(fillers.map(baseWord));
  return s.split(/\s+/).filter(Boolean).map((w) => (w === "हां" ? "हाँ" : NEG[w] ?? w)).filter((w) => !drop.has(baseWord(w))).join(" ");
}

const baseWord = (w) => normalize1(w);
function normalize1(w) {
  return String(w).normalize("NFD").replace(/़/g, "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

/** Matching form: ignore chandrabindu/anusvara and chandra-vowel (ऑ/ॉ) spelling differences. */
function fold(s) {
  return s.replace(/ँ/g, "ं").replace(/ॉ/g, "ा").replace(/ऑ/g, "आ");
}
const norm = (s, fillers) => fold(normalize(s, fillers));

// Keyword normalization keeps "*" (word-suffix wildcard) which normalize() would strip.
const normKw = (k) => k.split("*").map((x) => norm(x)).join("*");
const esc = (s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
/** Phrase regex on token boundaries; a trailing/inner "*" matches any word suffix. */
function phraseRe(phrase) {
  return new RegExp(`(?:^|\\s)${esc(phrase).replace(/\*/g, "\\S*")}(?=\\s|$)`, "u");
}
const hasPhrase = (text, phrase) => phraseRe(phrase).test(text);

function findAlias(text, entries, idKey) {
  let best = null;
  for (const e of entries ?? []) {
    for (const a of e.aliases ?? []) {
      const alias = norm(a);
      if (alias && hasPhrase(text, alias) && (!best || alias.length > best.len)) best = { e, len: alias.length };
    }
  }
  return best ? best.e : null;
}

function contactSlots(c) {
  return c ? { contact_id: c.id, contact_name: c.name, contact_spoken: c.spoken_name ?? c.name } : {};
}
function placeSlots(p) { return p ? { place_id: p.id, place_name: p.name, place_address: p.address } : {}; }

export function detectIntent(text, family, intents) {
  const t = norm(text, intents.fillers);
  const none = { intent: null, slots: {}, confidence: 0, missing: [] };
  if (!t) return none;
  const contact = findAlias(t, family?.contacts);
  const place = findAlias(t, family?.places);
  const found = { contact: !!contact, place: !!place };

  let best = null;
  for (const it of intents.intents) {
    // Spelling variants that normalize to the same phrase (फोन / फ़ोन) count once (max weight).
    const kws = new Map();
    for (const [kw, w] of Object.entries(it.keywords)) {
      const k = normKw(kw);
      kws.set(k, Math.max(kws.get(k) ?? 0, w));
    }
    if ((it.block ?? []).some((b) => hasPhrase(t, normKw(b)))) continue;
    let score = 0;
    for (const [k, w] of kws) if (hasPhrase(t, k)) score += w;
    if (score > 0) for (const [slot, bonus] of Object.entries(it.slot_bonus ?? {})) if (found[slot]) score += bonus;
    if (score < intents.threshold) continue;
    const satisfied = (it.requires ?? []).every((r) => found[r]);
    if (!best || score > best.score || (score === best.score && satisfied && !best.satisfied)) best = { it, score, satisfied };
  }
  if (!best) return none;

  const { it, score } = best;
  let slots = {};
  const req = it.requires ?? [];
  if (req.includes("contact")) slots = { ...slots, ...contactSlots(contact) };
  if (req.includes("place")) slots = { ...slots, ...placeSlots(place) };
  if (it.slots_from === "helper") {
    slots = contactSlots((family?.contacts ?? []).find((c) => c.id === family.helper_contact_id));
  }
  const missing = req.filter((r) => !found[r]);
  return { intent: it.id, slots, confidence: Math.min(1, score / 6), missing };
}

const YES = ["हाँ", "हां", "हा", "हान", "हन", "हांजी", "हाँजी", "हम्म", "ओके", "यस", "haan", "han", "ha", "haa", "haanji", "hanji", "hmm", "ji", "जी", "yes", "yeah", "yep", "ok", "okay", "ठीक", "theek", "thik", "सही", "sahi", "बिल्कुल", "bilkul", "अच्छा", "acha", "accha"];
const NO = ["नहीं", "नही", "nahi", "nahin", "na", "ना", "no", "nope", "mat", "मत"];
const yesSet = new Set(YES.map((w) => norm(w)));
const noSet = new Set(NO.map((w) => norm(w)));
const tokens = (s) => norm(s).split(" ").filter(Boolean);

export function isNo(text) { return tokens(text).some((w) => noSet.has(w)); }
export function isYes(text) {
  const tk = tokens(text);
  return tk.some((w) => yesSet.has(w)) && !tk.some((w) => noSet.has(w));
}
