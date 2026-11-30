// Contract between recipes and the mock apps: every screen a recipe names exists, every target
// id template (filled with each demo contact / place) is rendered on that screen, and every
// state key a recipe checks is one the phone actually has.
import test from "node:test";
import assert from "node:assert/strict";
import { loadJson } from "./helpers.js";
import { registry, SCREENS } from "../js/apps/index.js";
import { STATE_KEYS } from "../js/screen.js";
import { fill } from "../js/i18n.js";
import { DEFAULT_STATE } from "../js/phone-state.js";

const family = loadJson("shared/demo-family.json");
const index = loadJson("shared/recipes/index.json");
const recipes = index.recipes.map((r) => loadJson(`shared/recipes/${r.file}`));
const reg = registry(family);

function slotSets(recipe) {
  const sets = [{}];
  const out = [];
  if (recipe.slots.includes("contact")) {
    for (const c of family.contacts) out.push({ contact_id: c.id, contact_name: c.name, contact_spoken: c.spoken_name });
  }
  if (recipe.slots.includes("place")) {
    for (const p of family.places) out.push({ place_id: p.id, place_name: p.name, place_address: p.address });
  }
  return out.length ? out : sets;
}

function stateKeysOf(cond) {
  return Object.keys({ ...(cond?.state ?? {}), ...(cond?.state_min ?? {}) });
}

for (const recipe of recipes) {
  test(`registry: ${recipe.id} targets and screens exist in the mock apps`, () => {
    for (const step of recipe.steps) {
      assert.ok(reg[step.screen], `${recipe.id}/${step.id}: screen "${step.screen}" missing`);
      for (const slots of slotSets(recipe)) {
        const id = fill(step.target, slots);
        assert.ok(reg[step.screen].ids.includes(id), `${recipe.id}/${step.id}: "${id}" not on screen "${step.screen}"`);
      }
      if (step.success?.screen) assert.ok(reg[step.success.screen], `${recipe.id}/${step.id}: success screen "${step.success.screen}" missing`);
      for (const k of stateKeysOf(step.success)) assert.ok(STATE_KEYS.includes(k), `${recipe.id}/${step.id}: state "${k}" unknown`);
    }
    for (const k of stateKeysOf(recipe.already?.when)) assert.ok(STATE_KEYS.includes(k), `${recipe.id}: already state "${k}" unknown`);
  });
}

test("registry: Screen ID Registry from the Task 1 contract", () => {
  const must = {
    home: ["app.phone", "app.whatsapp", "app.settings", "app.cab", "app.upi", "app.camera_gallery", "app.clock", "sys.quick_settings_handle"],
    calling: ["call.end"],
    wa_chat: ["wa.attach"],
    wa_attach: ["wa.attach.gallery"],
    wa_gallery: ["wa.photo.1"],
    wa_preview: ["wa.send"],
    quick_settings: ["qs.torch", "qs.silent", "qs.mobile_data", "qs.aeroplane", "qs.volume_up"],
    cab_home: ["cab.where_to"],
    cab_pickup: ["cab.pickup_confirm"],
    cab_vehicle: ["cab.vehicle.auto"],
    cab_fare: ["cab.fare", "cab.book"],
    cab_booked: ["cab.driver", "cab.otp"],
    clock_alarms: ["clock.alarm.morning"],
  };
  for (const [screen, ids] of Object.entries(must)) {
    for (const id of ids) assert.ok(reg[screen]?.ids.includes(id), `${screen}: ${id}`);
  }
  for (const c of family.contacts) {
    assert.ok(reg.dialer.ids.includes(`dialer.contact.${c.id}`));
    assert.ok(reg.wa_chats.ids.includes(`wa.chat.${c.id}`));
  }
  for (const p of family.places) assert.ok(reg.cab_search.ids.includes(`cab.recent.${p.id}`));
  assert.equal(reg.upi_home.sensitive, true);
});

test("registry: every screen belongs to an app and Saathi's own controls are never in it", () => {
  for (const [name, s] of Object.entries(reg)) {
    assert.ok(s.app, `${name} has an app`);
    assert.ok(!s.ids.some((id) => id.startsWith("saathi.")), `${name} lists a Saathi control`);
  }
  assert.ok(Object.keys(SCREENS).length >= 17);
});

test("registry: the phone starts with every state key the recipes use", () => {
  for (const k of STATE_KEYS) assert.ok(k in DEFAULT_STATE, k);
});
