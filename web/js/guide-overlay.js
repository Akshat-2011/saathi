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
    // Vertically, the outer ring (8px outside the ring box) also keeps off neighbouring text,
    // such as a list heading right above a row: then the ring tucks just inside the target.
    const pad = 7;
    const edge = 14;
    const { padTop, padBottom } = verticalPads(el, box, r, pad);
    const left = Math.max(edge, r.left - box.left - pad);
    const top = Math.max(edge, r.top - box.top - padTop);
    const right = Math.min(box.width - edge, r.right - box.left + pad);
    const bottom = Math.min(box.height - edge, r.bottom - box.top + padBottom);
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    Object.assign(ring.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` });
    ring.style.setProperty("--rr", `${Math.min(radius + pad, (bottom - top) / 2)}px`);
    // The "यहाँ" postmark: the first spot (top-right, top-left, bottom-right, bottom-left, then
    // inside the ring's trailing edge) that covers no other text or control on the screen.
    tag.textContent = tagText();
    const spot = tagSpot(el, box, { left, top, right, bottom });
    tag.style.left = `${spot.x - left - 4}px`;
    tag.style.top = `${spot.y - top - 4}px`;
    ring.classList.toggle("tag-below", spot.below);
    ring.hidden = false;
    if (stamp) {
      ring.classList.remove("is-stamping");
      void ring.offsetWidth; // restart the stamp-in
      ring.classList.add("is-stamping");
    }
    return true;
  }

  const TAG = 72;

  /** Boxes (layer coordinates) of every other control and every piece of text on screen. */
  const hasOwnText = (node) => [...node.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());

  /** Text-bearing elements on screen (box coordinates), including the target's own words. */
  function textBoxes(box) {
    const out = [];
    scope.querySelectorAll("*").forEach((node) => {
      if (node.closest("svg") && node.tagName.toLowerCase() !== "svg") return;
      if (!hasOwnText(node)) return;
      const r = node.getBoundingClientRect();
      if (r.width && r.height) out.push({ node, x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height });
    });
    return out;
  }

  /** Boxes the tag must not cover: other controls, and every piece of text, the target's included. */
  function obstacles(target, box) {
    const out = [];
    scope.querySelectorAll("[data-a11y]").forEach((node) => {
      if (node === target || node.contains(target) || target.contains(node)) return;
      const r = node.getBoundingClientRect();
      if (r.width && r.height) out.push({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height });
    });
    for (const t of textBoxes(box)) if (!t.node.contains(target)) out.push(t);
    return out;
  }

  /** Shrink the top / bottom padding so the outer ring clears text just above or below the target. */
  function verticalPads(target, box, r, pad) {
    const OUTER = 8;
    const t = { top: r.top - box.top, bottom: r.bottom - box.top, left: r.left - box.left, right: r.right - box.left };
    let padTop = pad;
    let padBottom = pad;
    for (const o of textBoxes(box)) {
      if (target.contains(o.node) || o.node.contains(target)) continue;
      if (o.x >= t.right || o.x + o.w <= t.left) continue;
      const ob = o.y + o.h;
      if (ob <= t.top && ob > t.top - pad - OUTER - 2) padTop = Math.min(padTop, Math.max(-10, t.top - ob - OUTER - 2));
      if (o.y >= t.bottom && o.y < t.bottom + pad + OUTER + 2) padBottom = Math.min(padBottom, Math.max(-10, o.y - t.bottom - OUTER - 2));
    }
    return { padTop, padBottom };
  }

  /** The target's leading icon (pin, avatar initial, tile icon), if it has one at its start. */
  function leadingIcon(target, box) {
    const tr = target.getBoundingClientRect();
    for (const node of target.querySelectorAll("span, svg")) {
      const r = node.getBoundingClientRect();
      const square = r.width >= 28 && Math.abs(r.width - r.height) < 6;
      if (square && r.left - tr.left < 40 && !hasOwnText(node)) {
        return { cx: r.left - box.left + r.width / 2, cy: r.top - box.top + r.height / 2 };
      }
      if (square && r.left - tr.left < 40 && hasOwnText(node) && node.textContent.trim().length <= 2) {
        return { cx: r.left - box.left + r.width / 2, cy: r.top - box.top + r.height / 2 }; // an initial
      }
    }
    return null;
  }

  function overlap(a, b) {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  }

  function tagSpot(target, box, { left, top, right, bottom }) {
    const clampX = (x) => Math.min(box.width - TAG - 4, Math.max(4, x));
    const fits = (y) => y >= 4 && y <= box.height - TAG - 4;
    const icon = leadingIcon(target, box);
    const cands = [
      { x: clampX(right - TAG + 22), y: top - TAG + 24, below: false },
      { x: clampX(left - 22), y: top - TAG + 24, below: false },
      { x: clampX(right - TAG + 22), y: bottom - 24, below: true },
      { x: clampX(left - 22), y: bottom - 24, below: true },
      // a full-width row: sit on its own leading icon (the pin or the initial), never on its words
      ...(icon ? [{ x: clampX(icon.cx - TAG / 2), y: Math.round(icon.cy - TAG / 2), below: false, onIcon: true }] : []),
      { x: clampX(right - TAG - 8), y: Math.round((top + bottom - TAG) / 2), below: false },
    ].filter((c) => fits(c.y));
    if (!cands.length) return { x: clampX(right - TAG - 8), y: Math.max(4, top), below: false };
    const obs = obstacles(target, box);
    let best = null;
    for (const c of cands) {
      // A circle: test its middle square so near-misses at the corners do not count.
      const r = { x: c.x + 10, y: c.y + 10, w: TAG - 20, h: TAG - 20 };
      const cost = obs.reduce((sum, o) => sum + overlap(r, o), 0);
      if (cost === 0) return c;
      if (!best || cost < best.cost) best = { ...c, cost };
    }
    return best;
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
    /** The stamped area (ring plus tag) in the layer's coordinates, or null when nothing is stamped. */
    rect() {
      if (ring.hidden) return null;
      const box = layer.getBoundingClientRect();
      const out = { top: Infinity, bottom: -Infinity, left: Infinity, right: -Infinity };
      for (const r of [ring.getBoundingClientRect(), tag.getBoundingClientRect()]) {
        // the outer ring sits 12px outside the ring's box
        out.top = Math.min(out.top, r.top - box.top - 12);
        out.bottom = Math.max(out.bottom, r.bottom - box.top + 12);
        out.left = Math.min(out.left, r.left - box.left - 12);
        out.right = Math.max(out.right, r.right - box.left + 12);
      }
      return out;
    },
    get visible() { return !ring.hidden; },
  };
}
