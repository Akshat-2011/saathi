// Phone app: contact list and the calling screen.
import { h } from "../dom.js";
import { icon } from "../icons.js";
import { appBar, avatar } from "./common.js";
import { baseName, initialOf } from "../text.js";

export const screens = {
  dialer: {
    app: "phone",
    ids: (family) => (family?.contacts ?? []).map((c) => `dialer.contact.${c.id}`),
    render(ctx) {
      const contacts = ctx.family?.contacts ?? [];
      return h("div", { class: "m-page" },
        appBar(ctx, ctx.L("फ़ोन", "Phone", "Phone"), { back: false }),
        h("div", { class: "m-tabs", role: "presentation" },
          h("span", { class: "m-tab" }, ctx.L("हाल के", "Recents", "Haal ke")),
          h("span", { class: "m-tab is-on" }, ctx.L("संपर्क", "Contacts", "Contacts")),
          h("span", { class: "m-tab" }, ctx.L("कीपैड", "Keypad", "Keypad"))),
        contacts.length
          ? h("div", { class: "m-list" }, contacts.map((c) =>
            ctx.button(`dialer.contact.${c.id}`, {
              class: "m-row",
              label: c.name,
              onTap: () => ctx.go("calling", { contact: c.id }),
            },
            avatar(c.name, initialOf(c.name)),
            h("span", { class: "m-row-main" }, h("span", { class: "m-row-title" }, baseName(c.name)),
              h("span", { class: "m-row-sub" }, [c.relation, c.phone_masked].filter(Boolean).join(" · "))),
            h("span", { class: "m-row-end" }, icon("phone")))))
          : h("p", { class: "m-empty" }, ctx.L("कोई संपर्क नहीं। परिवार सेटअप में नाम जोड़िए।", "No contacts. Add names in family setup.", "Koi contact nahin. Parivar setup mein naam jodiye.")));
    },
  },

  calling: {
    app: "phone",
    ids: () => ["call.end"],
    render(ctx) {
      const c = (ctx.family?.contacts ?? []).find((x) => x.id === ctx.params.contact);
      const status = h("p", { class: "m-call-status" }, ctx.L("कॉल लग रहा है…", "Calling…", "Call lag raha hai…"));
      const started = Date.now();
      const t = setInterval(() => {
        const s = Math.floor((Date.now() - started) / 1000);
        if (s < 3) return;
        const mm = String(Math.floor((s - 3) / 60)).padStart(2, "0");
        const ss = String((s - 3) % 60).padStart(2, "0");
        status.textContent = ctx.L(`बात हो रही है · ${mm}:${ss}`, `On call · ${mm}:${ss}`, `Baat ho rahi hai · ${mm}:${ss}`);
      }, 1000);
      ctx.onCleanup(() => clearInterval(t));
      return h("div", { class: "m-call" },
        avatar(c?.name ?? "", initialOf(c?.name ?? "?"), "is-big"),
        h("p", { class: "m-call-name" }, baseName(c?.name ?? "")),
        h("p", { class: "m-call-sub" }, [c?.relation, c?.phone_masked].filter(Boolean).join(" · ")),
        status,
        h("p", { class: "m-call-note" }, ctx.L("डेमो कॉल: असली फ़ोन नहीं लगता", "Demo call: no real call is placed", "Demo call: asli phone nahin lagta")),
        ctx.button("call.end", { class: "m-call-end", label: ctx.L("कॉल काटें", "End call", "Call kaatein"), onTap: () => ctx.home() }, icon("phone")));
    },
  },
};
