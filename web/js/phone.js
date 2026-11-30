// The simulated Android phone: state, a navigation stack, the status bar and nav bar, and the
// mock app screens. Only the user's own taps (or the #selftest driver standing in for them)
// change it; Saathi only reads it through screen.js.
import { h } from "./dom.js";
import { icon } from "./icons.js";
import { SCREENS } from "./apps/index.js";
import { DEFAULT_STATE } from "./phone-state.js";
import { localizeFamily } from "./text.js";

export function createPhone(root, { getFamily, getLang, onChange, onTap }) {
  let state = { ...DEFAULT_STATE };
  let stack = [{ screen: "home", params: {} }];
  const handlers = new Map();
  let cleanups = [];

  const top = () => stack[stack.length - 1];
  /** Mock-app text: Hindi, English, or Roman Hinglish (falls back to Hindi). */
  const L = (hi, en, hl) => { const l = getLang(); return l === "en" ? en : l === "hl" ? (hl ?? hi) : hi; };
  const timeText = () => new Date().toLocaleTimeString(getLang() === "hi" ? "hi-IN" : "en-IN", { hour: "numeric", minute: "2-digit" });

  function button(id, opts = {}, ...kids) {
    const el = h("button", {
      type: "button",
      class: opts.class,
      "aria-label": opts.label,
      "aria-pressed": opts["aria-pressed"],
      "aria-disabled": opts["aria-disabled"],
      "data-a11y": id,
      "data-role": opts.role,
    }, ...kids);
    const fn = () => { onTap?.(id); opts.onTap?.(); };
    el.addEventListener("click", fn);
    handlers.set(id, fn);
    return el;
  }

  function push(screen, params) { stack.push({ screen, params }); render("nav"); }

  function makeCtx() {
    const t = top();
    return {
      screen: t.screen,
      params: t.params,
      state,
      family: localizeFamily(getFamily(), getLang()),
      lang: getLang(),
      L,
      button,
      countTap: (id) => onTap?.(id),
      onCleanup: (fn) => cleanups.push(fn),
      set(patch, { render: doRender = true } = {}) { state = { ...state, ...patch }; if (doRender) render("state"); },
      /** Open an app at its first screen, with fresh params. */
      open: (_app, screen) => push(screen, {}),
      go: (screen, patch = {}) => push(screen, { ...top().params, ...patch }),
      back: () => { if (stack.length > 1) stack.pop(); render("nav"); },
      home: () => { stack = [{ screen: "home", params: {} }]; render("nav"); },
      backTo(screen, patch = {}) {
        while (stack.length > 1 && top().screen !== screen) stack.pop();
        if (top().screen !== screen) stack.push({ screen, params: {} });
        top().params = { ...top().params, ...patch };
        render("nav");
      },
    };
  }

  function statusBar() {
    const s = state;
    const marks = [
      s.torch && ["torch", L("टॉर्च चालू", "Torch on", "Torch chalu")],
      s.silent && ["bellOff", L("साइलेंट", "Silent", "Silent")],
      s.alarm && ["alarm", L("अलार्म चालू", "Alarm set", "Alarm chalu")],
      s.aeroplane && ["plane", L("एयरोप्लेन मोड", "Aeroplane mode", "Aeroplane mode")],
      s.mobile_data && !s.aeroplane && ["data", L("मोबाइल डेटा", "Mobile data", "Mobile data")],
    ].filter(Boolean);
    return h("div", { class: "sb", role: "status", "aria-label": marks.map((m) => m[1]).join(", ") || L("फ़ोन की स्थिति", "Phone status", "Phone ki sthiti") },
      h("span", { class: "sb-time" }, timeText()),
      h("span", { class: "sb-icons", "aria-hidden": "true" }, marks.map((m) => icon(m[0])), icon("signal"), icon("battery")));
  }

  function navBar(ctx) {
    return h("nav", { class: "nb", "aria-label": L("फ़ोन के बटन", "Phone buttons", "Phone ke button") },
      button("nav.back", { class: "nb-btn", label: L("पीछे", "Back", "Peeche"), onTap: () => ctx.back() }, icon("navBack")),
      button("nav.home", { class: "nb-btn", label: L("होम (गोल बटन)", "Home (round button)", "Home (gol button)"), onTap: () => ctx.home() }, icon("navHome")),
      button("nav.recents", { class: "nb-btn", label: L("हाल के ऐप", "Recent apps", "Haal ke app") }, icon("navRecents")));
  }

  function render(reason = "render") {
    const focusedId = document.activeElement?.closest?.("[data-a11y]")?.getAttribute("data-a11y");
    for (const fn of cleanups) fn();
    cleanups = [];
    handlers.clear();
    const t = top();
    const def = SCREENS[t.screen] ?? SCREENS.home;
    const ctx = makeCtx();
    const content = def.render(ctx);
    root.setAttribute("data-app", def.app);
    root.setAttribute("data-screen", t.screen);
    root.setAttribute("data-sensitive", def.sensitive ? "true" : "false");
    root.replaceChildren(statusBar(), h("div", { class: `m-content s-${t.screen}` }, content), navBar(ctx));
    if (focusedId && root.contains(document.activeElement) === false) {
      root.querySelector(`[data-a11y="${CSS.escape(focusedId)}"]`)?.focus({ preventScroll: true });
    }
    onChange?.({ reason, screen: t.screen });
  }

  setInterval(() => { const el = root.querySelector(".sb-time"); if (el) el.textContent = timeText(); }, 20000);

  return {
    render,
    get state() { return state; },
    get screen() { return top().screen; },
    root,
    /** Run the handler a user tap would run. Used only by the #selftest driver. */
    activate(id) { const fn = handlers.get(id); if (!fn) return false; fn(); return true; },
    /** A hardware key (the volume rocker): the user's own input, so it counts as their tap. */
    press(id, patch) { onTap?.(id); state = { ...state, ...patch }; render("state"); },
    /**
     * Saathi's own actions, only the ones Android gives any app through a system API: torch
     * (CameraManager), volume and ringer mode (AudioManager), placing a call (ACTION_CALL). Never a
     * tap on another app's control, so it does not count as a tap.
     */
    system(patch) { state = { ...state, ...patch }; render("system"); },
    startCall(contactId) { stack.push({ screen: "calling", params: { contact: contactId } }); render("system"); },
    /** Show a screen directly, for the self-test's registry check only. */
    preview(screen, params = {}) { stack.push({ screen, params }); render("preview"); },
    reset() { state = { ...DEFAULT_STATE }; stack = [{ screen: "home", params: {} }]; render("reset"); },
  };
}
