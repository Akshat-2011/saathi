import test from "node:test";
import assert from "node:assert/strict";
import { normalize, detectIntent, isYes, isNo } from "../js/intent.js";
import { loadJson } from "./helpers.js";

const family = loadJson("shared/demo-family.json");
const intents = loadJson("shared/intents.json");
const cases = loadJson("shared/test-cases/intents.json");

test("fixture has at least 30 cases", () => assert.ok(cases.length >= 30));

for (const c of cases) {
  test(`intent parity: "${c.text}" -> ${c.intent}`, () => {
    const r = detectIntent(c.text, family, intents);
    assert.equal(r.intent, c.intent);
    for (const [k, v] of Object.entries(c.slots ?? {})) assert.equal(r.slots[k], v, `slot ${k}`);
    if (c.missing) assert.deepEqual(r.missing, c.missing);
    if (c.intent === null) assert.equal(r.confidence, 0);
  });
}

test("every recipe-bound intent points to a recipe file listed in the index", () => {
  const index = loadJson("shared/recipes/index.json").recipes.map((r) => r.id);
  for (const i of intents.intents) if (i.recipe) assert.ok(index.includes(i.recipe), i.recipe);
});

test("photo plus contact beats call_family", () => {
  assert.equal(detectIntent("priya ko photo bhejo", family, intents).intent, "whatsapp_photo");
});

test("help intent sets slots to the helper contact", () => {
  const r = detectIntent("madad", family, intents);
  assert.equal(r.slots.contact_id, family.helper_contact_id);
  assert.equal(r.slots.contact_name, "राहुल (बेटा)");
  assert.deepEqual(r.missing, []);
});

test("ties go to the earlier intent", () => {
  const doc = { threshold: 1, fillers: [], intents: [
    { id: "a", recipe: null, requires: [], keywords: { foo: 2 } },
    { id: "b", recipe: null, requires: [], keywords: { foo: 2 } }] };
  assert.equal(detectIntent("foo", family, doc).intent, "a");
});

test("tie prefers the intent whose required slots are satisfied", () => {
  const doc = { threshold: 1, fillers: [], intents: [
    { id: "needs_contact", recipe: "x", requires: ["contact"], keywords: { foo: 2 } },
    { id: "free", recipe: "y", requires: [], keywords: { foo: 2 } }] };
  assert.equal(detectIntent("foo", family, doc).intent, "free");
  assert.equal(detectIntent("foo rahul", family, doc).intent, "needs_contact");
});

test("block phrases disqualify an intent", () => {
  assert.equal(detectIntent("आवाज़ कम करो", family, intents).intent, null);
  assert.equal(detectIntent("volume kam karo", family, intents).intent, null);
});

test("contact slots include a bracket-free spoken name", () => {
  assert.equal(detectIntent("rahul ko phone lagao", family, intents).slots.contact_spoken, "राहुल बेटा");
});

test("normalize: case, punctuation, spaces, variants, fillers", () => {
  assert.equal(normalize("  Torch,   JALA do!! "), "torch jala do");
  assert.equal(normalize("हां"), "हाँ");
  assert.equal(normalize("फ़ोन"), "फोन");
  assert.equal(normalize("अरे please torch ji", ["अरे", "please", "ji"]), "torch");
  assert.equal(normalize("रुको।"), "रुको");
});

test("isYes / isNo", () => {
  for (const y of ["हाँ", "हां", "haan", "ha", "ji", "जी", "yes", "ok", "ठीक है", "theek hai", "हाँ जी", "Haan ji!", "ओके", "यस", "हान", "ओके जी", "हन", "हांजी", "हाँ हाँ", "हम्म", "जी हाँ", "हाँ कर दो", "बिल्कुल", "haanji", "हाँ, करो", "acha theek hai"]) {
    assert.equal(isYes(y), true, y);
    assert.equal(isNo(y), false, y);
  }
  for (const n of ["नहीं", "nahi", "na", "no", "mat", "मत करो", "नहीं नहीं", "Nahi ji", "नहीं मत करो", "na karo"]) {
    assert.equal(isNo(n), true, n);
    assert.equal(isYes(n), false, n);
  }
  // A new request during a question is not a yes to the old one.
  for (const x of ["प्रिया को फ़ोन कर दो", "मंदिर चलो", "torch jala do"]) assert.equal(isYes(x), false, x);
  for (const x of ["", "torch jalao", "asdf"]) {
    assert.equal(isYes(x), false);
    assert.equal(isNo(x), false);
  }
});
