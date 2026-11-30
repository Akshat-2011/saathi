import test from "node:test";
import assert from "node:assert/strict";
import {
  dueReminders, snooze, shouldAlertFamily, markShown, markTaken, upsert, pruneLog,
  SNOOZE_MS, ALERT_AFTER_MS,
} from "../js/reminders.js";

const meds = [
  { id: "bp", name: "BP की गोली", times: ["09:00", "21:00"] },
  { id: "sugar", name: "शुगर की गोली", times: ["09:00"] },
];
const at = (h, m, day = 30) => new Date(2026, 10, day, h, m, 0, 0).getTime();
const MIN = 60 * 1000;

test("nothing due before the time", () => {
  assert.deepEqual(dueReminders(meds, [], at(8, 59)), []);
});

test("both medicines due at 09:05, with the name as entered", () => {
  const due = dueReminders(meds, [], at(9, 5));
  assert.equal(due.length, 2);
  assert.deepEqual(due.map((d) => d.name).sort(), ["BP की गोली", "शुगर की गोली"].sort());
  assert.ok(due.every((d) => d.time === "09:00" && d.due === at(9, 0)));
  assert.notEqual(due[0].key, due[1].key);
});

test("taken reminder is not due again", () => {
  const [first] = dueReminders(meds, [], at(9, 5));
  const log = upsert([], markTaken(markShown(first, at(9, 5)), at(9, 6)));
  const due = dueReminders(meds, log, at(9, 7));
  assert.ok(!due.some((d) => d.key === first.key));
  assert.equal(due.length, 1);
});

test("snooze is 10 minutes", () => {
  const [first] = dueReminders(meds, [], at(9, 0));
  const s = snooze(markShown(first, at(9, 0)), at(9, 1));
  assert.equal(s.status, "snoozed");
  assert.equal(s.snooze_until, at(9, 1) + SNOOZE_MS);
  assert.equal(SNOOZE_MS, 10 * MIN);
  const log = upsert([], s);
  assert.ok(!dueReminders(meds, log, at(9, 10)).some((d) => d.key === first.key), "not due at +9 min");
  assert.ok(dueReminders(meds, log, at(9, 11)).some((d) => d.key === first.key), "due again at +10 min");
});

test("reminder survives reload", () => {
  const [first] = dueReminders(meds, [], at(9, 0));
  const log = upsert([], markShown(first, at(9, 0)));
  const reloaded = JSON.parse(JSON.stringify(log)); // what localStorage gives back
  const due = dueReminders(meds, reloaded, at(9, 3));
  const again = due.find((d) => d.key === first.key);
  assert.ok(again, "unanswered reminder is still due after reload");
  assert.equal(again.shown_at, at(9, 0), "keeps the first shown time");
});

test("markShown keeps the first shown time, but a snoozed one restarts the clock", () => {
  const [first] = dueReminders(meds, [], at(9, 0));
  const shown = markShown(first, at(9, 0));
  assert.equal(markShown(shown, at(9, 5)).shown_at, at(9, 0));
  const reshown = markShown(snooze(shown, at(9, 1)), at(9, 11));
  assert.equal(reshown.shown_at, at(9, 11));
  assert.equal(reshown.status, "shown");
});

test("family alert after 30 minutes unanswered, with consent", () => {
  const [first] = dueReminders(meds, [], at(9, 0));
  const shown = markShown(first, at(9, 0));
  assert.equal(ALERT_AFTER_MS, 30 * MIN);
  assert.equal(shouldAlertFamily(shown, true, at(9, 29)), false);
  assert.equal(shouldAlertFamily(shown, true, at(9, 30)), true);
  assert.equal(shouldAlertFamily({ ...shown, alerted: true }, true, at(9, 45)), false, "only once");
  assert.equal(shouldAlertFamily(markTaken(shown, at(9, 10)), true, at(9, 45)), false, "taken");
  assert.equal(shouldAlertFamily(snooze(shown, at(9, 10)), true, at(9, 45)), false, "answered with later");
});

test("no consent no alert", () => {
  const [first] = dueReminders(meds, [], at(9, 0));
  const shown = markShown(first, at(9, 0));
  assert.equal(shouldAlertFamily(shown, false, at(10, 30)), false);
  assert.equal(shouldAlertFamily(shown, undefined, at(10, 30)), false);
});

test("old scheduled times outside the window do not fire", () => {
  // 09:00 is more than 4 hours ago at 13:30
  assert.deepEqual(dueReminders([{ id: "bp", name: "x", times: ["09:00"] }], [], at(13, 30)), []);
});

test("evening reminder still fires just after midnight", () => {
  const due = dueReminders([{ id: "bp", name: "x", times: ["23:30"] }], [], at(0, 15, 31)); // day 31 of November rolls over to Dec 1, 00:15
  assert.equal(due.length, 1);
});

test("invalid times and empty input are ignored", () => {
  assert.deepEqual(dueReminders([{ id: "a", name: "x", times: ["9", "25:00", "", null] }], [], at(9, 5)), []);
  assert.deepEqual(dueReminders(undefined, undefined, at(9, 5)), []);
});

test("pruneLog drops entries older than two days", () => {
  const log = [{ key: "a", due: at(9, 0, 27), status: "taken" }, { key: "b", due: at(9, 0), status: "taken" }];
  assert.deepEqual(pruneLog(log, at(10, 0)).map((e) => e.key), ["b"]);
});

test("times scheduled before the phone was first opened do not fire", () => {
  assert.deepEqual(dueReminders(meds, [], at(11, 0), at(10, 0)), []);
  assert.equal(dueReminders(meds, [], at(9, 5), at(8, 0)).length, 2);
  // unanswered or snoozed entries still come back regardless
  const [first] = dueReminders(meds, [], at(9, 0));
  const log = upsert([], markShown(first, at(9, 0)));
  assert.equal(dueReminders(meds, log, at(9, 20), at(9, 10)).length, 1);
});
