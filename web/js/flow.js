// Pure flow rules for the orchestrator. No DOM.

/**
 * Which mode to go back to after a medicine reminder closes. A mode is restored only if the
 * state behind it still exists (रुको during the reminder may have cleared it), else idle.
 */
export function modeAfterReminder(before, { pending = null, start = null, session = null } = {}) {
  if (session?.status === "running") return "guiding";
  if (before === "announce" && pending) return "announce";
  if (before === "pick" && pending?.missing?.length) return "pick";
  if (before === "prestep" && start) return "prestep";
  return "idle";
}
