// Redaction helpers. Pure, no DOM. Used before anything leaves the phone.

const SENSITIVE_ROLES = new Set(["otp", "password", "pin"]);

export function redactText(s) {
  if (typeof s !== "string") return "";
  return s
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[ईमेल]")
    .replace(/(?<![0-9०-९])(?:\+91[\s-]?|[0०])?[0-9०-९]{5}[\s-]?[0-9०-९]{5}(?![0-9०-९])/g, "[फ़ोन]")
    .replace(/(?<![0-9०-९\[])[0-9०-९]{4,6}(?![0-9०-९])/g, "[कोड]");
}

/** Returns a copy of the snapshot without otp/password/pin elements. */
export function stripSensitive(snapshot) {
  return { ...snapshot, elements: (snapshot?.elements ?? []).filter((e) => !SENSITIVE_ROLES.has(e.role)) };
}
