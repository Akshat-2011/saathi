// Shared pieces for the mock apps: an app bar and a demo tag. Mock apps are plain and generic.
import { h } from "../dom.js";
import { icon } from "../icons.js";

export function appBar(ctx, title, { back = true, tag = false, extra = null } = {}) {
  return h("header", { class: "m-bar" },
    back ? ctx.button(`${ctx.screen}.back`, { class: "m-icon-btn", label: ctx.L("पीछे", "Back", "Peeche"), onTap: () => ctx.back() }, icon("back")) : null,
    h("h2", { class: "m-title" }, title, tag ? demoTag(ctx) : null),
    extra);
}

export const demoTag = (ctx) => h("span", { class: "m-demo" }, ctx.L("डेमो", "demo", "demo"));

export function avatar(name, initial, cls = "") {
  return h("span", { class: `m-avatar ${cls}`, "aria-hidden": "true" }, initial);
}
