// Hinglish ("hl"): Roman text on screen, the Devanagari (hi) line spoken.
import test from "node:test";
import assert from "node:assert/strict";
import { loadJson } from "./helpers.js";
import { createSession, nextAction } from "../js/engine.js";
import { pick, fill, slotsFor, spokenLang } from "../js/i18n.js";

const DEV = /[ऀ-ॿ]/;
const index = loadJson("shared/recipes/index.json");
const recipes = index.recipes.map((r) => loadJson(`shared/recipes/${r.file}`));
const home = { app: "home", screen: "home", sensitive: false, state: { torch: false }, elements: [{ id: "sys.quick_settings_handle", role: "button", label: "x" }] };

test("spokenLang: Hinglish is spoken as Hindi, others as themselves", () => {
  assert.equal(spokenLang("hl"), "hi");
  assert.equal(spokenLang("hi"), "hi");
  assert.equal(spokenLang("en"), "en");
});

test("slotsFor: @hl keys override only in Hinglish", () => {
  const s = { contact_spoken: "राहुल बेटा", "contact_spoken@hl": "Rahul beta" };
  assert.equal(fill("{contact_spoken}", slotsFor(s, "hl")), "Rahul beta");
  assert.equal(fill("{contact_spoken}", slotsFor(s, "hi")), "राहुल बेटा");
  assert.equal(fill("{contact_spoken}", slotsFor({ contact_spoken: "राहुल" }, "hl")), "राहुल");
});

test("engine: hl action shows Roman and speaks Devanagari", () => {
  const torch = recipes.find((r) => r.id === "torch_on");
  const a = nextAction(createSession(torch, {}, "hl"), home);
  assert.equal(a.type, "guide");
  assert.ok(!DEV.test(a.say), a.say);
  assert.ok(DEV.test(a.speak), a.speak);
  assert.equal(a.speak, pick(torch.steps[0].say, "hi"));
});

test("engine: hi and en actions speak what they show", () => {
  const torch = recipes.find((r) => r.id === "torch_on");
  for (const lang of ["hi", "en"]) {
    const a = nextAction(createSession(torch, {}, lang), home);
    assert.equal(a.say, a.speak);
  }
});

test("engine: a recipe without hl falls back to hi for the hl display line", () => {
  const torch = structuredClone(recipes.find((r) => r.id === "torch_on"));
  delete torch.steps[0].say.hl;
  const a = nextAction(createSession(torch, {}, "hl"), home);
  assert.equal(a.say, torch.steps[0].say.hi);
  assert.equal(a.speak, torch.steps[0].say.hi);
});

test("engine: hl mismatch and blocked lines are Roman, spoken in Hindi", () => {
  const torch = recipes.find((r) => r.id === "torch_on");
  const m = nextAction(createSession(torch, {}, "hl"), { ...home, screen: "wa_chats", elements: [] });
  assert.equal(m.type, "mismatch");
  assert.ok(!DEV.test(m.say) && DEV.test(m.speak));
  const b = nextAction(createSession(torch, {}, "hl"), { ...home, screen: "upi_home", sensitive: true });
  assert.equal(b.type, "blocked");
  assert.ok(!DEV.test(b.say) && DEV.test(b.speak));
});

test("engine: hl label fill uses the label on screen; the spoken line uses label_hi", () => {
  const cab = recipes.find((r) => r.id === "cab_book");
  const s = createSession(cab, { place_id: "mandir", place_name: "मंदिर", "place_name@hl": "Mandir" }, "hl");
  s.index = 5;
  const snap = { app: "cab", screen: "cab_fare", sensitive: false, state: {}, elements: [
    { id: "cab.fare", role: "text", label: "48 rupaye", label_hi: "48 रुपये" },
    { id: "cab.book", role: "button", label: "Auto book karein" }] };
  const a = nextAction(s, snap);
  assert.match(a.say, /48 rupaye/);
  assert.match(a.speak, /48 रुपये/);
  assert.ok(!DEV.test(a.say), a.say);
});

test("every recipe string has a Roman hl version with no Devanagari", () => {
  const lines = (r) => [r.title, r.confirm, r.already?.say, r.done, ...r.steps.flatMap((s) => [s.say, s.say_fallback])].filter(Boolean);
  for (const r of recipes) {
    for (const obj of lines(r)) {
      assert.ok(obj.hl, `${r.id}: missing hl for "${obj.hi}"`);
      assert.ok(!DEV.test(obj.hl), `${r.id}: Devanagari in hl "${obj.hl}"`);
      assert.equal((obj.hl.match(/\{[^}]+\}/g) ?? []).sort().join(), (obj.hi.match(/\{[^}]+\}/g) ?? []).sort().join(), `${r.id}: placeholders differ`);
    }
    // Recipes written before Hinglish were bumped when hl lines were added; alarm_off was born with them.
    if (r.id !== "alarm_off") assert.match(r.version, /^1\.[1-9]\d*\.\d+$/, `${r.id} version bumped`);
  }
});

test("confirm questions end on the question, so the mic opens the moment it is asked", () => {
  // A trailing "हाँ बोलिए।" kept the mic shut while the person was already answering "हाँ".
  for (const r of recipes) {
    for (const l of ["hi", "en", "hl"]) {
      const c = r.confirm[l];
      assert.match(c.trim(), /\?$/, `${r.id} confirm.${l} must end with the question: ${c}`);
    }
  }
});
