// Medicine reminders. Pure scheduling, no DOM and no storage: the app keeps `log` in
// localStorage ("saathi.medlog") and calls these with the current time in ms.
//
// A log entry: { key, med_id, name, time: "HH:MM", due, status: "shown"|"taken"|"snoozed",
//                shown_at?, snooze_until?, taken_at?, alerted? }
// The name is stored exactly as the family typed it. There is no dose field anywhere.

export const SNOOZE_MS = 10 * 60 * 1000;
export const ALERT_AFTER_MS = 30 * 60 * 1000;
/** A scheduled time still fires if the phone was off for a while, up to this long after. */
export const WINDOW_MS = 4 * 60 * 60 * 1000;
/** Unanswered entries stop coming back after this long. */
const STALE_MS = 12 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (n) => String(n).padStart(2, "0");
export const isValidTime = (s) => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

export function dayKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The local time `hhmm` on the calendar day that contains `dayMs`. */
export function dueAt(dayMs, hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(dayMs);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

/**
 * Reminders that should be on screen now: new scheduled ones, unanswered ones, expired snoozes.
 * `since` (optional): scheduled times before it never fire, so a reminder set for 09:00 does not
 * pop up the first time the phone is opened at 11:00.
 */
export function dueReminders(meds, log, now, since = -Infinity) {
  const entries = Array.isArray(log) ? log : [];
  const byKey = new Map(entries.map((e) => [e.key, e]));
  const out = new Map();
  for (const day of [now - DAY_MS, now]) {
    for (const med of Array.isArray(meds) ? meds : []) {
      for (const t of med?.times ?? []) {
        if (!isValidTime(t)) continue;
        const due = dueAt(day, t);
        if (due > now || now - due >= WINDOW_MS || due < since) continue;
        const key = `${med.id}@${dayKey(due)}T${t}`;
        if (!byKey.has(key)) out.set(key, { key, med_id: med.id, name: med.name, time: t, due });
      }
    }
  }
  for (const e of entries) {
    if (now - (e.due ?? 0) >= STALE_MS) continue;
    const open = e.status === "shown" || (e.status === "snoozed" && (e.snooze_until ?? 0) <= now);
    if (open) out.set(e.key, e);
  }
  return [...out.values()].sort((a, b) => a.due - b.due || String(a.key).localeCompare(String(b.key)));
}

/** On screen now. Keeps the first shown time unless the entry was answered with बाद में. */
export function markShown(entry, now) {
  const keep = entry.status === "shown" && typeof entry.shown_at === "number";
  return { ...entry, status: "shown", shown_at: keep ? entry.shown_at : now };
}

export function markTaken(entry, now) {
  return { ...entry, status: "taken", taken_at: now };
}

/** बाद में: come back in 10 minutes. */
export function snooze(entry, now) {
  return { ...entry, status: "snoozed", snooze_until: now + SNOOZE_MS };
}

/** Tell the family only with consent, once, after 30 minutes without ले ली / बाद में. */
export function shouldAlertFamily(entry, consent, now) {
  if (consent !== true || !entry || entry.status !== "shown" || entry.alerted) return false;
  return typeof entry.shown_at === "number" && now - entry.shown_at >= ALERT_AFTER_MS;
}

export function upsert(log, entry) {
  const rest = (Array.isArray(log) ? log : []).filter((e) => e.key !== entry.key);
  return [...rest, entry];
}

export function pruneLog(log, now) {
  return (Array.isArray(log) ? log : []).filter((e) => now - (e.due ?? 0) < 2 * DAY_MS);
}

/** The next scheduled time today or tomorrow, for "मेरी दवा कब है?". */
export function nextScheduled(meds, now) {
  let best = null;
  for (const day of [now, now + DAY_MS]) {
    for (const med of Array.isArray(meds) ? meds : []) {
      for (const t of med?.times ?? []) {
        if (!isValidTime(t)) continue;
        const due = dueAt(day, t);
        if (due > now && (!best || due < best.due)) best = { med_id: med.id, name: med.name, time: t, due };
      }
    }
  }
  return best;
}
