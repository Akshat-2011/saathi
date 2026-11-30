// Quick settings: torch, silent, mobile data, aeroplane mode and volume (0–5).
import { h } from "../dom.js";
import { icon } from "../icons.js";

export const VOLUME_MAX = 5;

const TILES = [
  { id: "qs.torch", key: "torch", icon: "torch", hi: "टॉर्च", en: "Torch" },
  { id: "qs.silent", key: "silent", icon: "bellOff", hi: "साइलेंट", en: "Silent" },
  { id: "qs.mobile_data", key: "mobile_data", icon: "data", hi: "मोबाइल डेटा", en: "Mobile data" },
  { id: "qs.aeroplane", key: "aeroplane", icon: "plane", hi: "एयरोप्लेन मोड", en: "Aeroplane mode" },
];

export const screens = {
  quick_settings: {
    app: "quick_settings",
    ids: () => [...TILES.map((t) => t.id), "qs.volume_up"],
    render(ctx) {
      const st = ctx.state;
      const onOff = (on) => (on ? ctx.L("चालू", "On") : ctx.L("बंद", "Off"));
      const tiles = TILES.map((t) => {
        const on = !!st[t.key];
        return ctx.button(t.id, {
          class: `q-tile${on ? " is-on" : ""}`,
          label: `${ctx.L(t.hi, t.en)}: ${onOff(on)}`,
          "aria-pressed": on ? "true" : "false",
          onTap: () => {
            const patch = { [t.key]: !on };
            if (t.key === "aeroplane" && !on) patch.mobile_data = false;
            ctx.set(patch);
          },
        }, h("span", { class: "q-tile-ic" }, icon(t.icon)),
        h("span", { class: "q-tile-text" }, h("span", { class: "q-tile-name" }, ctx.L(t.hi, t.en)), h("span", { class: "q-tile-state" }, onOff(on))));
      });
      const vol = Math.max(0, Math.min(VOLUME_MAX, st.volume ?? 0));
      const meter = h("span", { class: "q-meter", role: "img", "aria-label": ctx.L(`आवाज़ ${vol} में से ${VOLUME_MAX}`, `Volume ${vol} of ${VOLUME_MAX}`) },
        Array.from({ length: VOLUME_MAX }, (_, i) => h("i", { class: i < vol ? "is-on" : "" })));
      return h("div", { class: "q-panel" },
        h("div", { class: "q-head" },
          h("p", { class: "q-time" }, new Date().toLocaleTimeString(ctx.lang === "en" ? "en-IN" : "hi-IN", { hour: "numeric", minute: "2-digit" })),
          h("p", { class: "q-title" }, ctx.L("त्वरित सेटिंग्स", "Quick settings"))),
        h("div", { class: "q-grid" }, tiles),
        h("div", { class: "q-volume" },
          h("span", { class: "q-vol-label" }, icon("volume"), ctx.L("आवाज़", "Volume")),
          ctx.button("qs.volume_down", { class: "q-vol-btn", label: ctx.L("आवाज़ कम", "Volume down"), onTap: () => ctx.set({ volume: Math.max(0, vol - 1) }) }, icon("minus")),
          meter,
          ctx.button("qs.volume_up", { class: "q-vol-btn", label: ctx.L("आवाज़ बढ़ाएँ", "Volume up"), onTap: () => ctx.set({ volume: Math.min(VOLUME_MAX, vol + 1) }) }, icon("plus"))),
        ctx.button("qs.close", { class: "q-close", label: ctx.L("सेटिंग्स बंद करें", "Close settings"), onTap: () => ctx.home() },
          h("span", { class: "m-handle-grip", "aria-hidden": "true" }), ctx.L("ऊपर करें", "Close")));
    },
  },
};
