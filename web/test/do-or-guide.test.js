// "Does what is safe, teaches the rest": the do-set is exactly what Android lets any app change
// through a system API. Everything inside another app, and the settings Android locks (aeroplane
// mode since 4.2, mobile data since 5.0), stays guided.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { root, loadJson } from "./helpers.js";
import { STATE_KEYS } from "../js/screen.js";

const recipes = loadJson("shared/recipes/index.json").recipes.map((r) => loadJson(`shared/recipes/${r.file}`));
const DEV = /[ऀ-ॿ]/;

test("do-set is exactly torch, volume, silent and starting a call", () => {
  const doIds = recipes.filter((r) => r.mode === "do").map((r) => r.id).sort();
  assert.deepEqual(doIds, ["call_family", "silent_off", "torch_on", "volume_up"]);
  for (const r of recipes) assert.ok(["do", "guide"].includes(r.mode), `${r.id} declares a mode`);
});

test("aeroplane mode and mobile data stay guided (Android blocks apps from changing them)", () => {
  for (const id of ["aeroplane_off", "mobile_data_on", "cab_book", "whatsapp_photo", "alarm_off"]) {
    const r = recipes.find((x) => x.id === id);
    assert.equal(r.mode, "guide", id);
    assert.equal(r.do, undefined, `${id} has no do spec`);
  }
});

test("each do spec only sets allowed system state, or places a call", () => {
  const ALLOWED = { torch: [true], silent: [false], volume: [4] };
  for (const r of recipes.filter((x) => x.mode === "do")) {
    assert.ok(r.do.set || r.do.call, r.id);
    for (const [k, v] of Object.entries(r.do.set ?? {})) {
      assert.ok(STATE_KEYS.includes(k), `${r.id}: ${k}`);
      assert.ok(ALLOWED[k]?.includes(v), `${r.id}: ${k}=${v} not allowed`);
    }
    if (r.do.call) assert.equal(r.do.call, "{contact_id}", r.id);
    for (const l of [r.announce, r.done]) {
      assert.ok(l.hi && l.en && l.hl && !DEV.test(l.hl), `${r.id}: lines in hi/en/hl`);
    }
    assert.ok(r.steps.length, `${r.id} keeps its guide steps for later "teach me"`);
  }
});

test("app code never acts on an app's elements; the do path goes through the phone's system API", () => {
  const app = fs.readFileSync(path.join(root, "web/js/app.js"), "utf8");
  assert.doesNotMatch(app, /\.click\(|dispatchEvent|\.submit\(|phone\.activate\(/);
  assert.match(app, /phone\.system\(recipe\.do\.set\)/);
  assert.match(app, /phone\.startCall\(/);
  const phone = fs.readFileSync(path.join(root, "web/js/phone.js"), "utf8");
  // system() changes state only; it must not run a control's tap handler.
  const sys = phone.slice(phone.indexOf("system(patch)"), phone.indexOf("startCall("));
  assert.doesNotMatch(sys, /handlers|onTap|activate/);
});

test("no yes/no step is left in the app", () => {
  const app = fs.readFileSync(path.join(root, "web/js/app.js"), "utf8");
  assert.doesNotMatch(app, /askConfirm|confirmed\(|declined\(|"yesno"|askYesNo/);
});
