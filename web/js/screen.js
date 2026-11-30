// Screen snapshot: what the guide engine is allowed to see. It reads only; it never acts on
// the phone. Elements are the [data-a11y] nodes inside the phone screen root; OTP, password
// and PIN elements are dropped (and their text is never even read).
import { stripSensitive } from "./redact.js";

export const STATE_KEYS = ["torch", "volume", "silent", "mobile_data", "aeroplane", "wa_sent", "alarm"];
const SECRET_ROLES = new Set(["otp", "password", "pin"]);

const attr = (el, name) => (typeof el.getAttribute === "function" ? el.getAttribute(name) : null);

function isHidden(el) {
  if (el.hidden || attr(el, "aria-hidden") === "true") return true;
  if (typeof el.closest === "function" && el.closest("[hidden],[inert]")) return true;
  return false;
}

/** Spoken label: data-label, then aria-label, then visible text. */
export function labelOf(el) {
  const raw = attr(el, "data-label") ?? attr(el, "aria-label") ?? el.textContent ?? "";
  return String(raw).replace(/\s+/g, " ").trim();
}

export function snapshot(root, state = {}) {
  const nodes = root ? [...root.querySelectorAll("[data-a11y]")] : [];
  const elements = [];
  for (const el of nodes) {
    if (isHidden(el)) continue;
    const role = attr(el, "data-role") || "button";
    const secret = SECRET_ROLES.has(role);
    const item = { id: attr(el, "data-a11y"), role, label: secret ? "" : labelOf(el) };
    // Hinglish screens carry a Devanagari copy of a read-aloud label for the spoken line.
    const hi = attr(el, "data-label-hi");
    if (hi && !secret) item.label_hi = hi.replace(/\s+/g, " ").trim();
    elements.push(item);
  }
  const picked = {};
  for (const k of STATE_KEYS) if (k in state) picked[k] = state[k];
  return stripSensitive({
    app: attr(root, "data-app") ?? null,
    screen: attr(root, "data-screen") ?? null,
    sensitive: attr(root, "data-sensitive") === "true",
    state: picked,
    elements,
  });
}
