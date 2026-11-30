// Pure geometry for the Saathi overlay: where the caption card docks and where the bubble sits.
// Rects are {top, bottom, left, right} in the phone area's coordinates. No DOM.

export const intersects = (a, b) => !!a && !!b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const overlapH = (a, b) => Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * Dock the card at the top or the bottom of the usable band [minTop, maxBottom], on the side
 * away from the target. If the preferred side still overlaps and the other does not, flip.
 */
export function chooseDock(target, { height, minTop, maxBottom, left = 0, right = 1e6 }) {
  const top = { dock: "top", top: minTop };
  const bottom = { dock: "bottom", top: Math.max(minTop, maxBottom - height) };
  if (!target) return bottom;
  const rectOf = (d) => ({ top: d.top, bottom: d.top + height, left, right });
  const mid = (target.top + target.bottom) / 2;
  const [first, second] = mid > (minTop + maxBottom) / 2 ? [top, bottom] : [bottom, top];
  if (!intersects(rectOf(first), target)) return first;
  if (!intersects(rectOf(second), target)) return second;
  return overlapH(rectOf(first), target) <= overlapH(rectOf(second), target) ? first : second;
}

/** The bubble's top: where the user left it, unless that covers the target; then just above or below it. */
export function bubbleTop(wanted, { size, minTop, maxBottom, avoid, left, gap = 12 }) {
  const clamp = (y) => Math.min(maxBottom - size, Math.max(minTop, y));
  let y = clamp(wanted);
  const me = (yy) => ({ top: yy, bottom: yy + size, left, right: left + size });
  if (!avoid) return y;
  const grown = { top: avoid.top - gap, bottom: avoid.bottom + gap, left: avoid.left - gap, right: avoid.right + gap };
  if (!intersects(me(y), grown)) return y;
  const above = grown.top - size;
  const below = grown.bottom;
  if (above >= minTop) return above;
  if (below + size <= maxBottom) return below;
  return y;
}
