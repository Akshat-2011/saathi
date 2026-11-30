// Redaction helpers. Pure, no DOM. Used before anything leaves the phone.

const SENSITIVE_ROLES = new Set(["otp", "password", "pin"]);

export function redactText(s) {
  if (typeof s !== "string") return "";
  return s
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[ईमेल]")
    .replace(/(?<!\d)(?:\+91[\s-]?)?\d{5}[\s-]?\d{5}(?!\d)/g, "[फ़ोन]")
    .replace(/(?<![\d\[])\d{4,6}(?!\d)/g, "[कोड]");
}

/** Returns a copy of the snapshot without otp/password/pin elements. */
export function stripSensitive(snapshot) {
  return { ...snapshot, elements: (snapshot?.elements ?? []).filter((e) => !SENSITIVE_ROLES.has(e.role)) };
}
