// Browser speech recognition: Saathi, not Chrome, decides when the speaker has finished.
// Older speakers pause mid-sentence ("राहुल को ... फोन करना है"); a short pause must not end the turn.
import { test, mock } from "node:test";
import assert from "node:assert/strict";

class FakeRecognition {
  static last = null;
  constructor() { FakeRecognition.last = this; this.stopped = false; }
  start() { this.onstart?.(); }
  stop() { this.stopped = true; queueMicrotask(() => this.onend?.()); }
  abort() { this.onend?.(); }
  /** Deliver one recognition result, as Chrome does. */
  say(text, isFinal = true) {
    const r = Object.assign([{ transcript: text }], { isFinal });
    this.onresult?.({ resultIndex: 0, results: [r] });
  }
}

const flush = () => new Promise((r) => setImmediate(r));

test("a short mid-sentence pause does not end the turn; a long silence does", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  globalThis.webkitSpeechRecognition = FakeRecognition;
  try {
    const speech = await import("../js/speech.js");
    speech.initSpeech({ sarvam: false });
    const heard = speech.listen("hi");
    const rec = FakeRecognition.last;
    assert.equal(rec.continuous, true, "Chrome must not end the turn on its own at the first pause");

    rec.say("राहुल को");
    mock.timers.tick(900); // a natural pause while thinking
    assert.equal(rec.stopped, false, "a 0.9 s pause ended the turn too early");

    // In continuous mode Chrome reports the whole session so far.
    rec.onresult({ resultIndex: 1, results: [Object.assign([{ transcript: "राहुल को" }], { isFinal: true }), Object.assign([{ transcript: " फोन करना है" }], { isFinal: true })] });
    mock.timers.tick(1000);
    assert.equal(rec.stopped, false, "the quiet window must restart after new speech");

    mock.timers.tick(1000); // now well past the quiet window
    assert.equal(rec.stopped, true, "a long silence should end the turn");
    await flush();
    const { text } = await heard;
    assert.equal(text, "राहुल को फोन करना है");
  } finally {
    mock.timers.reset();
    delete globalThis.webkitSpeechRecognition;
  }
});
