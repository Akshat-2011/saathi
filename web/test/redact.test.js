import test from "node:test";
import assert from "node:assert/strict";
import { redactText, stripSensitive } from "../js/redact.js";

test("redactText masks phone numbers", () => {
  assert.equal(redactText("call 9876543210 now"), "call [फ़ोन] now");
  assert.equal(redactText("+91 98765 43210"), "[फ़ोन]");
  assert.equal(redactText("+91-9876543210"), "[फ़ोन]");
});
test("redactText masks Devanagari digits and 0-prefixed mobile numbers", () => {
  assert.equal(redactText("९८७६५४३२१०"), "[फ़ोन]");
  assert.equal(redactText("09876543210"), "[फ़ोन]");
  assert.equal(redactText("०९८७६५४३२१०"), "[फ़ोन]");
  assert.equal(redactText("कोड ४८२१ है"), "कोड [कोड] है");
  assert.equal(redactText("x 98765 43210 y"), "x [फ़ोन] y");
});
test("redactText masks 4-6 digit codes", () => {
  assert.equal(redactText("OTP 4821 is"), "OTP [कोड] is");
  assert.equal(redactText("code 123456"), "code [कोड]");
  assert.equal(redactText("room 12 floor 3"), "room 12 floor 3");
});
test("redactText masks emails", () => {
  assert.equal(redactText("mail a.b@example.com ok"), "mail [ईमेल] ok");
});
test("redactText leaves clean text and handles non-strings", () => {
  assert.equal(redactText("राहुल को फ़ोन करो"), "राहुल को फ़ोन करो");
  assert.equal(redactText(undefined), "");
});
test("stripSensitive drops otp/password/pin elements, keeps others, does not mutate", () => {
  const snap = { app: "cab", screen: "cab_booked", sensitive: false, state: {}, elements: [
    { id: "cab.driver", role: "text", label: "रमेश" },
    { id: "cab.otp", role: "otp", label: "4821" },
    { id: "x.pw", role: "password", label: "abc" },
    { id: "x.pin", role: "pin", label: "1234" }] };
  const out = stripSensitive(snap);
  assert.deepEqual(out.elements.map((e) => e.id), ["cab.driver"]);
  assert.equal(snap.elements.length, 4);
  assert.equal(out.screen, "cab_booked");
});
