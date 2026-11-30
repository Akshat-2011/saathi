// Speech in and out. Sarvam through the backend (api/stt, api/tts) when api/info says the key
// is set; otherwise the browser's Web Speech (hi-IN / en-IN). Every line is spoken one sentence
// at a time so the caption can follow along. Nothing here stores audio.
import { apiPost, apiPostForm } from "./api.js";
import { splitSentences } from "./text.js";

const cfg = { muted: false, timeScale: 1 };
let caps = { sarvam: false, stt: "typed", tts: "captions", hindiVoice: false };
let SR = null;
let speakToken = null;
let activeListen = null;

export function configure(opts) { Object.assign(cfg, opts); }
export const capabilities = () => caps;

export function initSpeech(info) {
  SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition || null;
  const canRecord = !!(globalThis.navigator?.mediaDevices?.getUserMedia && globalThis.MediaRecorder);
  const sarvam = !!info?.sarvam && canRecord;
  const synth = "speechSynthesis" in globalThis;
  caps = {
    sarvam,
    stt: sarvam ? "sarvam" : SR ? "web" : "typed",
    tts: info?.sarvam ? "sarvam" : synth ? "web" : "captions",
    hindiVoice: false,
  };
  if (synth) {
    const check = () => { caps.hindiVoice = !!voiceFor("hi"); };
    check();
    globalThis.speechSynthesis.addEventListener?.("voiceschanged", check);
  }
  return caps;
}

function voiceFor(lang) {
  if (!("speechSynthesis" in globalThis)) return null;
  const voices = globalThis.speechSynthesis.getVoices();
  const want = lang === "en" ? ["en-in", "en-gb", "en"] : ["hi-in", "hi"];
  for (const w of want) {
    const matches = voices.filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(w));
    if (matches.length) return matches.find((v) => /google/i.test(v.name)) ?? matches[0];
  }
  return null;
}

const readMs = (s, rate) => Math.max(900, s.length * 75) / Math.max(0.5, rate || 1);

function pause(ms, token) {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    token.wake = () => { clearTimeout(t); resolve(); };
  });
}

function synthesize(text, lang, rate, token) {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "en" ? "en-IN" : "hi-IN";
    const v = voiceFor(lang);
    if (v) u.voice = v;
    u.rate = rate;
    let finished = false;
    const finish = () => { if (!finished) { finished = true; clearTimeout(guard); resolve(); } };
    // Chrome sometimes never fires onend; never hang the guide on it.
    const guard = setTimeout(finish, readMs(text, rate) * 2.5 + 2500);
    u.onend = finish;
    u.onerror = finish;
    token.wake = () => { globalThis.speechSynthesis.cancel(); finish(); };
    globalThis.speechSynthesis.speak(u);
  });
}

function playAudio(src, token) {
  return new Promise((resolve) => {
    const a = new Audio(src);
    const finish = () => resolve();
    a.onended = finish;
    a.onerror = finish;
    token.wake = () => { a.pause(); finish(); };
    a.play().catch(finish);
  });
}

async function speakOne(text, lang, rate, token) {
  if (cfg.muted) return pause(readMs(text, rate) * cfg.timeScale, token);
  if (caps.tts === "sarvam") {
    const res = await apiPost("api/tts", { text, lang, pace: rate }, 10000);
    if (token.cancelled) return undefined;
    if (res?.audio_base64) return playAudio(`data:${res.mime || "audio/wav"};base64,${res.audio_base64}`, token);
  }
  if ("speechSynthesis" in globalThis) return synthesize(text, lang, rate, token);
  return pause(readMs(text, rate), token);
}

/** Speak a line sentence by sentence. Resolves true if it finished, false if interrupted. */
export async function speak(text, { lang = "hi", rate = 0.85, onSentence } = {}) {
  cancelSpeech();
  const token = { cancelled: false, wake: null };
  speakToken = token;
  const parts = splitSentences(text);
  for (let i = 0; i < parts.length; i++) {
    if (token.cancelled) return false;
    onSentence?.(i, parts);
    await speakOne(parts[i], lang, rate, token);
  }
  if (speakToken === token) speakToken = null;
  return !token.cancelled;
}

export function cancelSpeech() {
  if (speakToken) { speakToken.cancelled = true; speakToken.wake?.(); speakToken = null; }
  if ("speechSynthesis" in globalThis) globalThis.speechSynthesis.cancel();
}

export const isSpeaking = () => !!speakToken;

function listenWeb(lang, { onInterim, onStart }) {
  return new Promise((resolve) => {
    const rec = new SR();
    rec.lang = lang === "en" ? "en-IN" : "hi-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    let finalText = "";
    let interim = "";
    let error = null;
    let settled = false;
    let mine = null;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(fallback);
      if (activeListen === mine) activeListen = null;
      resolve({ text: (finalText || interim).trim(), error });
    };
    rec.onstart = () => onStart?.();
    rec.onresult = (e) => {
      interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      onInterim?.(finalText + interim);
    };
    rec.onerror = (e) => { error = e.error || "error"; };
    rec.onend = done;
    let fallback = 0;
    // If onend never comes after stop(), settle anyway.
    const stopNow = () => { try { rec.stop(); } catch { done(); } fallback = setTimeout(done, 1500); };
    const timer = setTimeout(stopNow, 9000);
    mine = {
      stop: stopNow,
      abort: () => { error = "aborted"; try { rec.abort(); } catch { /* already ended */ } done(); },
    };
    activeListen = mine;
    try { rec.start(); } catch { error = "start-failed"; done(); }
  });
}

async function listenSarvam(lang, { onInterim, onStart }) {
  // A handle exists from the start, so an abort during the permission prompt is not lost.
  const pre = { aborted: false };
  const early = { stop: () => { pre.aborted = true; }, abort: () => { pre.aborted = true; } };
  activeListen = early;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    if (activeListen === early) activeListen = null;
    return { text: "", error: e?.name === "NotFoundError" ? "audio-capture" : "not-allowed" };
  }
  if (pre.aborted || activeListen !== early) {
    stream.getTracks().forEach((t) => t.stop());
    if (activeListen === early) activeListen = null;
    return { text: "", error: "aborted" };
  }
  return new Promise((resolve) => {
    const rec = new MediaRecorder(stream);
    const chunks = [];
    let aborted = false;
    const ac = new AudioContext();
    const an = ac.createAnalyser();
    an.fftSize = 1024;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize);
    let heard = false;
    const started = performance.now();
    let lastLoud = started;
    const stop = () => { if (rec.state !== "inactive") rec.stop(); };
    // Stop after 1.3 s of quiet once speech started, after 5 s of nothing, or at 8 s.
    const iv = setInterval(() => {
      an.getByteTimeDomainData(buf);
      let peak = 0;
      for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
      const now = performance.now();
      if (peak > 18) { heard = true; lastLoud = now; }
      if ((heard && now - lastLoud > 1300) || now - started > 8000 || (!heard && now - started > 5000)) stop();
    }, 100);
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = async () => {
      clearInterval(iv);
      stream.getTracks().forEach((t) => t.stop());
      ac.close().catch(() => {});
      if (activeListen === mine) activeListen = null;
      if (aborted) return resolve({ text: "", error: "aborted" });
      if (!heard) return resolve({ text: "", error: "no-speech" });
      onInterim?.("…");
      const form = new FormData();
      form.append("audio", new Blob(chunks, { type: rec.mimeType || "audio/webm" }), "speech.webm");
      form.append("lang", lang);
      const res = await apiPostForm("api/stt", form, 12000);
      if (res && typeof res.text === "string") return resolve({ text: res.text.trim(), error: null });
      if (SR) caps.stt = "web"; // Sarvam failed: use the browser from now on
      return resolve({ text: "", error: "stt-failed" });
    };
    const mine = { stop, abort: () => { aborted = true; stop(); } };
    activeListen = mine;
    try {
      rec.start();
    } catch {
      clearInterval(iv);
      stream.getTracks().forEach((t) => t.stop());
      ac.close().catch(() => {});
      if (activeListen === mine) activeListen = null;
      resolve({ text: "", error: "start-failed" });
      return;
    }
    onStart?.();
  });
}

/** Listen once. Resolves { text, error }; error is null, "no-speech", "not-allowed", "unsupported", "aborted"... */
export function listen(lang = "hi", handlers = {}) {
  abortListening();
  if (cfg.muted) return Promise.resolve({ text: "", error: "muted" });
  if (caps.stt === "sarvam") return listenSarvam(lang, handlers);
  if (caps.stt === "web" && SR) return listenWeb(lang, handlers);
  return Promise.resolve({ text: "", error: "unsupported" });
}

export const canListen = () => !cfg.muted && (caps.stt === "sarvam" || (caps.stt === "web" && !!SR));
export function stopListening() { activeListen?.stop(); }
export function abortListening() { activeListen?.abort(); }
export const isListening = () => !!activeListen;
