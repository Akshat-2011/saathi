// Saathi as an Android-style overlay: a floating mic bubble that opens into a caption card.
// The bubble can be dragged along the screen edge; the card docks top or bottom, away from the
// stamped target. Saathi's own controls only: nothing here touches the mock apps.
import { chooseDock, bubbleTop } from "./dock.js";

const SIZE = 68;
const EDGE = 8;
const STATUS = 30; // status bar
const NAV = 46; // Android nav bar
const MORPH_MS = 240;
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

export function createBubbleUI({ area, bubble, card, getAvoid, onTap }) {
  let side = "right";
  let wanted = null; // the user's chosen top
  let open = false;
  let anim = null;
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const band = () => ({ minTop: STATUS + EDGE, maxBottom: area.clientHeight - NAV - EDGE });

  function placeBubble() {
    const W = area.clientWidth;
    const { minTop, maxBottom } = band();
    if (wanted == null) wanted = Math.round(area.clientHeight * 0.4); // the open band above the app grid
    const left = side === "right" ? W - SIZE - EDGE : EDGE;
    const top = bubbleTop(wanted, { size: SIZE, minTop, maxBottom, avoid: getAvoid(), left });
    bubble.style.left = `${left}px`;
    bubble.style.top = `${top}px`;
    bubble.dataset.side = side;
  }

  function dock() {
    const { minTop, maxBottom } = band();
    card.style.maxHeight = `${maxBottom - minTop}px`;
    const height = card.offsetHeight;
    const d = chooseDock(getAvoid(), { height, minTop, maxBottom, left: EDGE, right: area.clientWidth - EDGE });
    card.style.top = `${d.top}px`;
    card.dataset.dock = d.dock;
    return d;
  }

  function morph(opening) {
    anim?.cancel();
    if (reduced() || typeof card.animate !== "function") return Promise.resolve();
    const b = bubble.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const cx = b.left + b.width / 2 - c.left;
    const cy = b.top + b.height / 2 - c.top;
    const far = Math.hypot(Math.max(cx, c.width - cx), Math.max(cy, c.height - cy));
    const small = `circle(${SIZE / 2}px at ${cx}px ${cy}px)`;
    const big = `circle(${far}px at ${cx}px ${cy}px)`;
    anim = card.animate(
      [{ clipPath: opening ? small : big, opacity: opening ? 0.6 : 1 }, { clipPath: opening ? big : small, opacity: opening ? 1 : 0.4 }],
      { duration: MORPH_MS, easing: EASE },
    );
    // Never wait on a frame that may not come (background tab, headless): cap the wait.
    return Promise.race([anim.finished.catch(() => {}), new Promise((r) => setTimeout(r, MORPH_MS + 80))]);
  }

  async function show() {
    if (open) { dock(); return; }
    open = true;
    card.hidden = false;
    dock();
    bubble.classList.add("is-hidden");
    bubble.setAttribute("aria-expanded", "true");
    await morph(true);
  }

  async function hide() {
    if (!open) return;
    open = false;
    await morph(false);
    if (open) return; // reopened meanwhile
    card.hidden = true;
    bubble.classList.remove("is-hidden");
    bubble.setAttribute("aria-expanded", "false");
    placeBubble();
  }

  // Tap opens; a drag (more than 8px) moves the bubble and snaps it to the nearer edge.
  let drag = null;
  bubble.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: false, top: bubble.offsetTop, left: bubble.offsetLeft };
    try { bubble.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
  });
  bubble.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 8) return;
    drag.moved = true;
    bubble.classList.add("is-dragging");
    bubble.style.left = `${drag.left + dx}px`;
    bubble.style.top = `${drag.top + dy}px`;
  });
  const finish = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    bubble.classList.remove("is-dragging");
    if (!d.moved) return;
    side = bubble.offsetLeft + SIZE / 2 < area.clientWidth / 2 ? "left" : "right";
    wanted = bubble.offsetTop;
    placeBubble();
    d.suppressClick = true;
    bubble.dataset.justDragged = "1";
  };
  bubble.addEventListener("pointerup", finish);
  bubble.addEventListener("pointercancel", finish);
  bubble.addEventListener("click", () => {
    if (bubble.dataset.justDragged) { delete bubble.dataset.justDragged; return; }
    onTap?.();
  });

  if ("ResizeObserver" in window) new ResizeObserver(() => { placeBubble(); if (open) dock(); }).observe(area);
  placeBubble();

  return {
    show,
    hide,
    dock,
    placeBubble,
    get open() { return open; },
  };
}
