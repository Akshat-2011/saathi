import test from "node:test";
import assert from "node:assert/strict";
import { createSession, nextAction, matches } from "../js/engine.js";
import { fill } from "../js/i18n.js";
import { loadJson } from "./helpers.js";

const cases = loadJson("shared/test-cases/engine.json");
const index = loadJson("shared/recipes/index.json").recipes;
const recipe = (id) => loadJson(`shared/recipes/${id}.json`);

function check(action, exp, label) {
  for (const k of ["type", "stepId", "target", "pointOnly", "final"]) {
    if (k in exp) assert.equal(action[k], exp[k], `${label}: ${k}`);
  }
  for (const s of exp.say_includes ?? []) assert.ok(action.say.includes(s), `${label}: say should include "${s}" got "${action.say}"`);
  for (const s of exp.say_excludes ?? []) assert.ok(!action.say.includes(s), `${label}: say should not include "${s}"`);
  if (exp.say_no_digits) assert.doesNotMatch(action.say, /[0-9०-९]/, `${label}: digits`);
}

for (const c of cases) {
  test(`engine: ${c.name}`, () => {
    const s = createSession(recipe(c.recipe), c.slots, c.lang ?? "hi");
    s.index = c.index ?? 0; // optional: start mid-recipe
    c.snapshots.forEach((snap, i) => check(nextAction(s, snap), c.expect[i], `#${i}`));
  });
}

test("createSession shape", () => {
  const s = createSession(recipe("torch_on"), {}, "hi");
  assert.deepEqual({ ...s, recipe: s.recipe.id }, { recipe: "torch_on", slots: {}, lang: "hi", index: 0, status: "running" });
});

test("status transitions: stopped on mismatch/blocked, done on completion", () => {
  const r = recipe("torch_on");
  const st = { torch: false };
  const home = { screen: "home", sensitive: false, state: st, elements: [{ id: "sys.quick_settings_handle", role: "button", label: "x" }] };
  let s = createSession(r, {}, "hi");
  nextAction(s, { ...home, screen: "elsewhere" });
  assert.equal(s.status, "stopped");
  s = createSession(r, {}, "hi");
  nextAction(s, { ...home, sensitive: true });
  assert.equal(s.status, "stopped");
  s = createSession(r, {}, "hi");
  nextAction(s, { ...home, state: { torch: true } });
  assert.equal(s.status, "done");
});

test("matcher: screen, state, state_min, element, AND, never", () => {
  const snap = { screen: "a", state: { v: 4, t: true }, elements: [{ id: "e1" }] };
  assert.equal(matches({ screen: "a" }, snap), true);
  assert.equal(matches({ screen: "b" }, snap), false);
  assert.equal(matches({ state: { t: true } }, snap), true);
  assert.equal(matches({ state: { t: false } }, snap), false);
  assert.equal(matches({ state: { missing: false } }, snap), false);
  assert.equal(matches({ state_min: { v: 4 } }, snap), true);
  assert.equal(matches({ state_min: { v: 5 } }, snap), false);
  assert.equal(matches({ state_min: { missing: 0 } }, snap), false);
  assert.equal(matches({ element: "e1" }, snap), true);
  assert.equal(matches({ element: "e2" }, snap), false);
  assert.equal(matches({ screen: "a", state: { t: true }, element: "e1" }, snap), true);
  assert.equal(matches({ screen: "a", element: "e2" }, snap), false);
  assert.equal(matches({ never: true }, snap), false);
});

test("fill: slots, missing slot, label keys", () => {
  assert.equal(fill("hi {a} and {b}", { a: "X" }), "hi X and ");
  assert.equal(fill("fare {label:cab.fare}", { "label:cab.fare": "₹85" }), "fare ₹85");
  assert.equal(fill("none", {}), "none");
});

test("every recipe is well formed and bilingual", () => {
  assert.equal(index.length, 9);
  for (const { id, file } of index) {
    const r = recipe(file.replace(".json", ""));
    assert.equal(r.id, id);
    assert.ok(r.steps.length >= 2, id);
    const strings = [r.title, r.announce, r.done, r.already?.say, ...r.steps.map((s) => s.say)].filter(Boolean);
    for (const t of strings) {
      assert.match(t.hi, /[ऀ-ॿ]/, `${id} hi is Devanagari`);
      assert.ok(t.en && t.en.length > 2, `${id} has en`);
    }
  }
});

test("cab recipe covers the spec flow", () => {
  const r = recipe("cab_book");
  assert.equal(r.steps.find((s) => s.id === "book").sensitive_action, true);
  assert.equal(r.steps.find((s) => s.id === "otp_reminder").point_only, true);
});
