// Home screen (launcher), plus the plain Gallery and Settings apps it opens.
import { h, svgEl } from "../dom.js";
import { icon } from "../icons.js";
import { appBar, demoTag } from "./common.js";
import { PHOTOS } from "./photos.js";

const APPS = [
  { id: "app.phone", icon: "phone", tone: "t-phone", hi: "फ़ोन", en: "Phone", hl: "Phone", open: ["phone", "dialer"] },
  { id: "app.whatsapp", icon: "chat", tone: "t-chat", hi: "WhatsApp", en: "WhatsApp", hl: "WhatsApp", demo: true, open: ["whatsapp", "wa_chats"] },
  { id: "app.cab", icon: "auto", tone: "t-cab", hi: "सवारी", en: "Savari", hl: "Savari", demo: true, open: ["cab", "cab_home"] },
  { id: "app.camera_gallery", icon: "photo", tone: "t-gallery", hi: "गैलरी", en: "Gallery", hl: "Gallery", open: ["gallery", "gallery"] },
  { id: "app.upi", icon: "wallet", tone: "t-pay", hi: "पेमेंट", en: "Payments", hl: "Payment", demo: true, open: ["upi", "upi_home"] },
  { id: "app.clock", icon: "alarm", tone: "t-clock", hi: "घड़ी", en: "Clock", hl: "Ghadi", open: ["clock", "clock_alarms"] },
  { id: "app.settings", icon: "gear", tone: "t-settings", hi: "सेटिंग्स", en: "Settings", hl: "Settings", open: ["settings", "settings"] },
];

function clock(ctx) {
  const now = new Date();
  const loc = ctx.lang === "hi" ? "hi-IN" : "en-IN";
  const time = now.toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" });
  const date = now.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" });
  return h("div", { class: "m-clock" }, h("p", { class: "m-clock-time" }, time), h("p", { class: "m-clock-date" }, date));
}

function handle(ctx) {
  // Pull down or tap: both open quick settings. A drag past 28px opens at once.
  let startY = null;
  let opened = false;
  const open = () => { if (!opened) { opened = true; ctx.open("quick_settings", "quick_settings"); } };
  const btn = ctx.button("sys.quick_settings_handle", {
    class: "m-handle",
    label: ctx.L("ऊपर की पीली पट्टी: सेटिंग्स खोलें", "Top yellow bar: open settings", "Upar ki peeli patti: settings kholein"),
    onTap: open,
  }, h("span", { class: "m-handle-grip", "aria-hidden": "true" }), h("span", {}, ctx.L("नीचे खींचें · सेटिंग्स", "Pull down · settings", "Neeche kheenchein · settings")), icon("chevronDown"));
  btn.addEventListener("pointerdown", (e) => { startY = e.clientY; });
  btn.addEventListener("pointermove", (e) => {
    if (startY != null && e.clientY - startY > 28) { startY = null; ctx.countTap("sys.quick_settings_handle"); open(); }
  });
  btn.addEventListener("pointerup", () => { startY = null; });
  return btn;
}

export const screens = {
  home: {
    app: "home",
    ids: () => ["sys.quick_settings_handle", ...APPS.map((a) => a.id)],
    render(ctx) {
      const grid = h("div", { class: "m-grid" },
        APPS.map((a) => ctx.button(a.id, {
          class: "m-app",
          label: ctx.L(a.hi, a.en, a.hl) + (a.demo ? ctx.L(" (डेमो)", " (demo)", " (demo)") : ""),
          onTap: () => ctx.open(a.open[0], a.open[1]),
        },
        h("span", { class: `m-app-tile ${a.tone}` }, icon(a.icon)),
        h("span", { class: "m-app-name" }, ctx.L(a.hi, a.en, a.hl)),
        a.demo ? demoTag(ctx) : null)));
      return h("div", { class: "m-home" }, handle(ctx), clock(ctx), grid);
    },
  },

  gallery: {
    app: "gallery",
    ids: () => PHOTOS.map((p) => `gallery.photo.${p.n}`),
    render(ctx) {
      return h("div", { class: "m-page" }, appBar(ctx, ctx.L("गैलरी", "Gallery", "Gallery")),
        h("div", { class: "m-photos" }, PHOTOS.map((p) =>
          ctx.button(`gallery.photo.${p.n}`, { class: "m-photo", label: ctx.L(p.hi, p.en, p.hl) }, svgEl(p.svg)))));
    },
  },

  settings: {
    app: "settings",
    ids: () => ["settings.network", "settings.sound", "settings.display", "settings.about"],
    render(ctx) {
      const rows = [
        ["settings.network", "data", "नेटवर्क और इंटरनेट", "Network and internet", "Network aur internet"],
        ["settings.sound", "volume", "आवाज़", "Sound", "Awaaz"],
        ["settings.display", "photo", "डिस्प्ले", "Display", "Display"],
        ["settings.about", "phone", "फ़ोन के बारे में", "About phone", "Phone ke baare mein"],
      ];
      return h("div", { class: "m-page" }, appBar(ctx, ctx.L("सेटिंग्स", "Settings", "Settings")),
        h("div", { class: "m-list" }, rows.map(([id, ic, hi, en, hl]) =>
          ctx.button(id, { class: "m-row", label: ctx.L(hi, en, hl) },
            h("span", { class: "m-row-icon" }, icon(ic)), h("span", { class: "m-row-main" }, ctx.L(hi, en, hl))))));
    },
  },
};
