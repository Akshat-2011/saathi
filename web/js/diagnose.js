// Complaint → cause, decided by the phone's own settings, not by a guess. Pure; no DOM.
// shared/diagnoses.json lists each symptom's possible causes in the order to check them.

/** Does the phone state meet a cause's `when` ({state}, {state_min}, {state_max})? */
export function stateMatches(when, state) {
  for (const [k, v] of Object.entries(when?.state ?? {})) if (state?.[k] !== v) return false;
  for (const [k, v] of Object.entries(when?.state_min ?? {})) if (!(state?.[k] >= v)) return false;
  for (const [k, v] of Object.entries(when?.state_max ?? {})) if (!(state?.[k] <= v)) return false;
  return true;
}

/** The causes of a symptom that are really present on this phone, in checking order. */
export function findCauses(symptomId, state, catalogue) {
  const s = catalogue?.symptoms?.[symptomId];
  if (!s) return [];
  return s.causes
    .filter((id) => stateMatches(catalogue.causes[id]?.when, state))
    .map((id) => ({ id, ...catalogue.causes[id] }));
}
