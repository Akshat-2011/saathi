import test from "node:test";
import assert from "node:assert/strict";
import { modeAfterReminder } from "../js/flow.js";
import { reminderReply } from "../js/text.js";

test("reminder reply: negation is never 'taken'", () => {
  assert.equal(reminderReply("नहीं ली"), "later");
  assert.equal(reminderReply("maine nahi li"), "later");
  assert.equal(reminderReply("abhi nahi li hai"), "later");
  assert.equal(reminderReply("no, not taken"), "later");
  assert.equal(reminderReply("मत"), "later");
  assert.equal(reminderReply("ले ली"), "taken");
  assert.equal(reminderReply("haan le li"), "taken");
  assert.equal(reminderReply("baad mein"), "later");
  assert.equal(reminderReply("क्या?"), null);
});

const running = { status: "running" };

test("mode after reminder: a running session resumes guiding", () => {
  assert.equal(modeAfterReminder("guiding", { session: running }), "guiding");
  assert.equal(modeAfterReminder("idle", { session: running }), "guiding");
});

test("mode after reminder: a question resumes only if its state still exists", () => {
  assert.equal(modeAfterReminder("announce", { pending: { missing: [] } }), "announce");
  assert.equal(modeAfterReminder("announce", { pending: null }), "idle");
  assert.equal(modeAfterReminder("pick", { pending: { missing: ["place"] } }), "pick");
  assert.equal(modeAfterReminder("pick", { pending: { missing: [] } }), "idle");
  assert.equal(modeAfterReminder("pick", {}), "idle");
});

test("mode after reminder: prestep needs its start state (stale after रुको)", () => {
  assert.equal(modeAfterReminder("prestep", { start: { recipe: {}, slots: {} } }), "prestep");
  assert.equal(modeAfterReminder("prestep", { start: null }), "idle");
});

test("mode after reminder: anything else is idle", () => {
  assert.equal(modeAfterReminder(null, {}), "idle");
  assert.equal(modeAfterReminder("reminder", {}), "idle");
  assert.equal(modeAfterReminder("guiding", { session: { status: "done" } }), "idle");
});
