// Complaint diagnosis: the cause comes from the phone's state, and the catalogue only points at
// fixes (recipes) that exist, with lines in all three languages.
import test from "node:test";
import assert from "node:assert/strict";
import { loadJson } from "./helpers.js";
import { findCauses, stateMatches } from "../js/diagnose.js";
import { STATE_KEYS } from "../js/screen.js";
import { DEFAULT_STATE } from "../js/phone-state.js";

const cat = loadJson("shared/diagnoses.json");
const intents = loadJson("shared/intents.json");
const recipeIds = loadJson("shared/recipes/index.json").recipes.map((r) => r.id);
const DEV = /[ऀ-ॿ]/;
const ids = (list) => list.map((c) => c.id);

test("stateMatches: state, state_min, state_max", () => {
  assert.equal(stateMatches({ state: { silent: true } }, { silent: true }), true);
  assert.equal(stateMatches({ state: { silent: true } }, { silent: false }), false);
  assert.equal(stateMatches({ state_max: { volume: 2 } }, { volume: 2 }), true);
  assert.equal(stateMatches({ state_max: { volume: 2 } }, { volume: 3 }), false);
  assert.equal(stateMatches({ state_min: { volume: 4 } }, { volume: 4 }), true);
  assert.equal(stateMatches({ state_max: { volume: 2 } }, {}), false);
});

test("no sound on the demo phone: silent first, then the low volume", () => {
  assert.deepEqual(ids(findCauses("no_sound", DEFAULT_STATE, cat)), ["silent_on", "volume_low"]);
  assert.deepEqual(ids(findCauses("no_sound", { ...DEFAULT_STATE, silent: false }, cat)), ["volume_low"]);
  assert.deepEqual(ids(findCauses("no_sound", { ...DEFAULT_STATE, silent: false, volume: 4 }, cat)), []);
});

test("internet: aeroplane mode hides mobile data as a cause", () => {
  const air = { ...DEFAULT_STATE, aeroplane: true, mobile_data: false };
  assert.deepEqual(ids(findCauses("no_internet", air, cat)), ["aeroplane_on"]);
  assert.deepEqual(ids(findCauses("no_internet", DEFAULT_STATE, cat)), ["data_off"]);
  assert.deepEqual(ids(findCauses("call_fail", DEFAULT_STATE, cat)), []);
  assert.deepEqual(ids(findCauses("call_fail", air, cat)), ["aeroplane_on"]);
});

test("unknown symptom: no causes, no throw", () => {
  assert.deepEqual(findCauses("nope", DEFAULT_STATE, cat), []);
});

test("catalogue contract: recipes exist, state keys are real, symptoms match intents", () => {
  for (const [id, c] of Object.entries(cat.causes)) {
    assert.ok(recipeIds.includes(c.recipe), `${id}: recipe ${c.recipe}`);
    for (const part of ["state", "state_min", "state_max"]) {
      for (const k of Object.keys(c.when[part] ?? {})) assert.ok(STATE_KEYS.includes(k), `${id}: state ${k}`);
    }
  }
  const diagIntents = intents.intents.filter((i) => i.diagnose);
  assert.deepEqual(diagIntents.map((i) => i.diagnose).sort(), Object.keys(cat.symptoms).sort());
  for (const i of diagIntents) assert.equal(i.recipe, null, `${i.id} has no recipe of its own`);
  for (const [id, s] of Object.entries(cat.symptoms)) {
    assert.ok(s.causes.length, `${id} has causes`);
    for (const c of s.causes) assert.ok(cat.causes[c], `${id}: cause ${c}`);
  }
});

test("catalogue lines: hi, en and Roman hl everywhere", () => {
  const lines = [cat.act_do, cat.act_guide, cat.next, ...Object.values(cat.causes).map((c) => c.explain), ...Object.values(cat.symptoms).map((s) => s.none)];
  for (const l of lines) {
    assert.ok(l.hi && l.en && l.hl, JSON.stringify(l));
    assert.ok(!DEV.test(l.hl) && !DEV.test(l.en), `Roman only: ${l.hl}`);
  }
});
