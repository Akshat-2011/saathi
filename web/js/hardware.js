// The phone's own side buttons. A short press on the volume rocker changes the volume; holding
// it for 3 s stands in for "both volume keys held" (Android's accessibility shortcut) and opens
// Saathi, without changing the volume. These are the user's own hardware input, not Saathi acting.

export const HOLD_MS = 3000;
export const SHORT_MS = 600;

/** What a press of this length means: "volume", "shortcut", or "none" (let go in between). */
export function classifyPress(ms, holdMs = HOLD_MS) {
  if (ms >= holdMs) return "shortcut";
  if (ms < SHORT_MS) return "volume";
  return "none";
}

/**
 * Wire a rocker. keys: [{el, dir: 1 | -1}]. Callbacks: onVolume(dir), onShortcut(),
 * onHold(progress 0..1) while held, onRelease(kind).
 */
export function createRocker(keys, { onVolume, onShortcut, onHold, onRelease, holdMs = HOLD_MS }) {
  let held = null; // { dir, start, fired, timer, raf }

  function begin(dir) {
    if (held) return;
    held = { dir, start: performance.now(), fired: false, timer: 0, raf: 0 };
    const h = held;
    const tick = () => {
      if (held !== h || h.fired) return;
      onHold?.(Math.min(1, (performance.now() - h.start) / holdMs), performance.now() - h.start);
      h.raf = requestAnimationFrame(tick);
    };
    h.raf = requestAnimationFrame(tick);
    h.timer = setTimeout(() => {
      if (held !== h) return;
      h.fired = true;
      onHold?.(1, holdMs);
      onShortcut?.();
    }, holdMs);
  }

  function end() {
    if (!held) return;
    const h = held;
    held = null;
    clearTimeout(h.timer);
    cancelAnimationFrame(h.raf);
    const kind = h.fired ? "shortcut" : classifyPress(performance.now() - h.start, holdMs);
    if (kind === "volume") onVolume?.(h.dir);
    onRelease?.(kind);
  }

  for (const { el, dir } of keys) {
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      begin(dir);
    });
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(ev, end);
    el.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); begin(dir); }
    });
    el.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); end(); } });
    el.addEventListener("blur", end);
    el.addEventListener("click", (e) => e.preventDefault());
  }
  return { begin, end, get holding() { return !!held; } };
}
