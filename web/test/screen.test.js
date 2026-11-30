import test from "node:test";
import assert from "node:assert/strict";
import { snapshot, labelOf } from "../js/screen.js";
import { splitSentences, initialOf, baseName, timeLabel, matchEntry, reminderReply } from "../js/text.js";
import { loadJson } from "./helpers.js";

// Minimal fake DOM: just what screen.js uses.
function el(attrs = {}, text = "", extra = {}) {
  return {
    textContent: text,
    hidden: false,
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    closest: () => null,
    ...extra,
  };
}
function root(attrs, children) {
  return { ...el(attrs), querySelectorAll: (sel) => (sel === "[data-a11y]" ? children : []) };
}

test("snapshot reads screen, app, state and labelled elements", () => {
  const r = root({ "data-app": "cab", "data-screen": "cab_fare" }, [
    el({ "data-a11y": "cab.fare", "data-role": "text", "data-label": "62 रुपये" }, "₹62"),
    el({ "data-a11y": "cab.book" }, "  ऑटो   बुक करें "),
  ]);
  const s = snapshot(r, { torch: false, volume: 2, junk: 1 });
  assert.equal(s.app, "cab");
  assert.equal(s.screen, "cab_fare");
  assert.equal(s.sensitive, false);
  assert.deepEqual(s.state, { torch: false, volume: 2 });
  assert.deepEqual(s.elements, [
    { id: "cab.fare", role: "text", label: "62 रुपये" },
    { id: "cab.book", role: "button", label: "ऑटो बुक करें" },
  ]);
});

test("OTP role removed, and its digits never appear anywhere in the snapshot", () => {
  const r = root({ "data-app": "cab", "data-screen": "cab_booked" }, [
    el({ "data-a11y": "cab.driver", "data-role": "text" }, "रमेश जी"),
    el({ "data-a11y": "cab.otp", "data-role": "otp", "aria-label": "कोड 4821" }, "4 8 2 1"),
    el({ "data-a11y": "login.pw", "data-role": "password" }, "hunter2"),
    el({ "data-a11y": "upi.pin", "data-role": "pin" }, "1234"),
  ]);
  const s = snapshot(r, {});
  assert.deepEqual(s.elements.map((e) => e.id), ["cab.driver"]);
  const dump = JSON.stringify(s);
  assert.ok(!/4821|4 8 2 1|hunter2|1234/.test(dump));
});

test("sensitive screen flag passes through", () => {
  const s = snapshot(root({ "data-app": "upi", "data-screen": "upi_home", "data-sensitive": "true" }, []), {});
  assert.equal(s.sensitive, true);
});

test("hidden elements are skipped", () => {
  const r = root({ "data-screen": "home" }, [
    el({ "data-a11y": "a" }, "A"),
    el({ "data-a11y": "b" }, "B", { hidden: true }),
    el({ "data-a11y": "c", "aria-hidden": "true" }, "C"),
    el({ "data-a11y": "d" }, "D", { closest: () => ({}) }),
  ]);
  assert.deepEqual(snapshot(r, {}).elements.map((e) => e.id), ["a"]);
});

test("labelOf precedence: data-label, aria-label, text", () => {
  assert.equal(labelOf(el({ "data-label": "x", "aria-label": "y" }, "z")), "x");
  assert.equal(labelOf(el({ "aria-label": "y" }, "z")), "y");
  assert.equal(labelOf(el({}, " z \n w ")), "z w");
});

test("splitSentences keeps danda and question marks", () => {
  assert.deepEqual(splitSentences("आप टॉर्च जलाना चाहते हैं? हाँ बोलिए।"), ["आप टॉर्च जलाना चाहते हैं?", "हाँ बोलिए।"]);
  assert.deepEqual(splitSentences("मंदिर चुनिए। पता: शिव मंदिर, गांधी रोड।"), ["मंदिर चुनिए।", "पता: शिव मंदिर, गांधी रोड।"]);
  assert.deepEqual(splitSentences("no end mark"), ["no end mark"]);
  assert.deepEqual(splitSentences("  "), []);
});

test("name plate helpers", () => {
  assert.equal(baseName("राहुल (बेटा)"), "राहुल");
  assert.equal(initialOf("राहुल (बेटा)"), "रा");
  assert.equal(initialOf("priya"), "P");
  assert.equal(timeLabel("09:00"), "सुबह 9:00");
  assert.equal(timeLabel("21:30"), "रात 9:30");
  assert.equal(timeLabel("21:30", "en"), "9:30 pm");
});

test("matchEntry picks a contact or place from a short reply", () => {
  const fam = loadJson("shared/demo-family.json");
  assert.equal(matchEntry("राहुल को", fam.contacts)?.id, "rahul");
  assert.equal(matchEntry("beti", fam.contacts)?.id, "priya");
  assert.equal(matchEntry("सब्ज़ी मंडी", fam.places)?.id, "sabzi_mandi");
  assert.equal(matchEntry("hospital jana hai", fam.places)?.id, "hospital");
  assert.equal(matchEntry("kuch nahi", fam.contacts), null);
});

test("reminder replies", () => {
  assert.equal(reminderReply("ले ली"), "taken");
  assert.equal(reminderReply("haan le li"), "taken");
  assert.equal(reminderReply("बाद में"), "later");
  assert.equal(reminderReply("baad mein"), "later");
  assert.equal(reminderReply("क्या?"), null);
});
