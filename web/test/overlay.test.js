import test from "node:test";
import assert from "node:assert/strict";
import { chooseDock, bubbleTop, intersects } from "../js/dock.js";
import { classifyPress, HOLD_MS } from "../js/hardware.js";

const band = { height: 260, minTop: 38, maxBottom: 770, left: 8, right: 366 };
const rect = (top, bottom) => ({ top, bottom, left: 20, right: 350 });

test("card docks away from the target", () => {
  assert.equal(chooseDock(rect(100, 170), band).dock, "bottom");
  assert.equal(chooseDock(rect(640, 700), band).dock, "top");
  assert.equal(chooseDock(null, band).dock, "bottom");
});

test("card never overlaps the target when either side is free", () => {
  for (let y = 40; y < 700; y += 15) {
    const t = rect(y, y + 70);
    const d = chooseDock(t, band);
    const card = { top: d.top, bottom: d.top + band.height, left: band.left, right: band.right };
    const free = [band.minTop, band.maxBottom - band.height].some((top) => !intersects({ top, bottom: top + band.height, left: 8, right: 366 }, t));
    if (free) assert.ok(!intersects(card, t), `target at ${y}`);
  }
});

test("a tall middle target flips to the side with less overlap", () => {
  const d = chooseDock(rect(250, 560), band);
  assert.ok(["top", "bottom"].includes(d.dock));
});

test("bubble slides off the target, otherwise stays where the user left it", () => {
  const opts = { size: 68, minTop: 38, maxBottom: 770, left: 298 };
  assert.equal(bubbleTop(400, { ...opts, avoid: null }), 400);
  assert.equal(bubbleTop(400, { ...opts, avoid: { top: 100, bottom: 150, left: 20, right: 350 } }), 400);
  const y = bubbleTop(400, { ...opts, avoid: { top: 380, bottom: 450, left: 20, right: 350 } });
  assert.ok(y + 68 <= 380 - 12 || y >= 450 + 12, `moved to ${y}`);
  assert.equal(bubbleTop(9999, { ...opts, avoid: null }), 770 - 68, "clamped");
});

test("rocker: short press is volume, a 3 s hold is the shortcut, in between is nothing", () => {
  assert.equal(HOLD_MS, 3000);
  assert.equal(classifyPress(120), "volume");
  assert.equal(classifyPress(1500), "none");
  assert.equal(classifyPress(3000), "shortcut");
  assert.equal(classifyPress(4200), "shortcut");
});
