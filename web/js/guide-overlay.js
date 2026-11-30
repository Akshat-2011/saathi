// The postmark highlight. It draws a double ring over the target's box inside the phone screen,
// on a layer that ignores the pointer, so the user's finger always reaches the real control.
// It only measures elements; it never acts on them.

export function createOverlay(layer, scope, { tagText = () => "यहाँ" } = {}) {
  const ring = document.createElement("div");
  ring.className = "pm-ring";
  ring.hidden = true;
  const tag = document.createElement("span");
  tag.className = "pm-tag";
  ring.append(tag);
  layer.append(ring);

  let targetId = null;
  let raf = 0;

  const find = (id) => (id ? scope.querySelector(`[data-a11y="${CSS.escape(id)}"]`) : null);

  function place(stamp) {
    const el = find(targetId);
    const box = layer.getBoundingClientRect();
    const r = el?.getBoundingClientRect();
    const visible = r && r.width > 0 && r.height > 0 && r.bottom > box.top + 4 && r.top < box.bottom - 4;
    if (!visible) { ring.hidden = true; return false; }
    // 7px around the target, but never closer than 14px to the screen edge, so all three rings
    // of a full-width row stay visible (they then sit just inside it).
    const pad = 7;
    const edge = 14;
    const left = Math.max(edge, r.left - box.left - pad);
    const top = Math.max(edge, r.top - box.top - pad);
    const right = Math.min(box.width - edge, r.right - box.left + pad);
    const bottom = Math.min(box.height - edge, r.bottom - box.top + pad);
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    Object.assign(ring.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` });
    ring.style.setProperty("--rr", `${Math.min(radius + pad, (bottom - top) / 2)}px`);
    // The "यहाँ" postmark sits over the ring's top-right corner; below it when there is no room
    // above, and always fully inside the screen.
    tag.textContent = tagText();
    const T = 72;
    const tagX = Math.min(box.width - T - 4, Math.max(4, right - T + 20)) - left;
    const above = top - T + 26 >= 4;
    const tagY = (above ? top - T + 26 : bottom - 26) - top;
    tag.style.left = `${tagX - 4}px`;
    tag.style.top = `${tagY - 4}px`;
    ring.classList.toggle("tag-below", !above);
    ring.hidden = false;
    if (stamp) {
      ring.classList.remove("is-stamping");
      void ring.offsetWidth; // restart the stamp-in
      ring.classList.add("is-stamping");
    }
    return true;
  }

  const refresh = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => place(false)); };
  window.addEventListener("resize", refresh);
  scope.addEventListener("scroll", refresh, true);
  if ("ResizeObserver" in window) new ResizeObserver(refresh).observe(scope);

  return {
    /** Stamp onto a target id. Re-showing the same id only re-measures. Returns false if absent. */
    show(id) { const changed = id !== targetId; targetId = id; return place(changed); },
    restamp() { return place(true); },
    refresh() { return place(false); },
    clear() { targetId = null; ring.hidden = true; },
    get target() { return targetId; },
    get visible() { return !ring.hidden; },
  };
}
