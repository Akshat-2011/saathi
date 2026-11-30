import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { root } from "./helpers.js";

const FORBIDDEN = /\.click\(|dispatchEvent|\.submit\(|\.value\s*=(?!=)/;

for (const f of ["engine.js", "guide-overlay.js", "screen.js"]) {
  const p = path.join(root, "web/js", f);
  test(`guide-only: ${f} never acts on elements`, { skip: !fs.existsSync(p) && "not present yet" }, () => {
    assert.doesNotMatch(fs.readFileSync(p, "utf8"), FORBIDDEN);
  });
}

test("guide-only: regex ignores === reads but catches assignments", () => {
  assert.doesNotMatch("if (a.value === 1) {}", FORBIDDEN);
  assert.match("el.value = 'x'", FORBIDDEN);
});

test("guide-only: engine.js exists", () => assert.ok(fs.existsSync(path.join(root, "web/js/engine.js"))));
