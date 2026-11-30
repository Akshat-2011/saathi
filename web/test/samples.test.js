// The demo panel's sample lines: each must reach its intent, with no slot missing, in every language,
// and together they must cover every kind of thing Saathi does.
import test from "node:test";
import assert from "node:assert/strict";
import { detectIntent } from "../js/intent.js";
import { loadJson } from "./helpers.js";

const { samples } = loadJson("shared/samples.json");
const intents = loadJson("shared/intents.json");
const family = loadJson("shared/demo-family.json");
const index = loadJson("shared/recipes/index.json");
const recipes = Object.fromEntries(index.recipes.map((r) => { const x = loadJson(`shared/recipes/${r.file}`); return [x.id, x]; }));

test("every sample line reaches its intent in hi, hl and en", () => {
  for (const s of samples) {
    for (const l of ["hi", "hl", "en"]) {
      assert.ok(s.say[l] && s.shows[l], `${s.id}: say/shows ${l}`);
      const r = detectIntent(s.say[l], family, intents);
      assert.equal(r.intent, s.intent, `${s.id} ${l}: "${s.say[l]}"`);
      assert.deepEqual(r.missing, [], `${s.id} ${l}: nothing left to ask`);
    }
  }
});

test("samples cover do, guide, complaint and help, and their kind matches the recipe", () => {
  assert.deepEqual(new Set(samples.map((s) => s.kind)), new Set(["do", "guide", "complaint", "help"]));
  for (const s of samples.filter((x) => x.kind === "do" || x.kind === "guide")) {
    const recipeId = intents.intents.find((i) => i.id === s.intent)?.recipe;
    assert.equal(recipes[recipeId]?.mode, s.kind, `${s.id} is a ${s.kind} task`);
  }
  assert.equal(new Set(samples.map((s) => s.id)).size, samples.length, "ids are unique");
});
