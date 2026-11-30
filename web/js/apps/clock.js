// Clock app: one alarm list. The morning alarm is on at the start of the demo, so
// "कल का अलार्म बंद करो" has something to turn off. Only the user's tap on the switch changes it.
import { h } from "../dom.js";
import { icon } from "../icons.js";
import { appBar } from "./common.js";

export const screens = {
  clock_alarms: {
    app: "clock",
    ids: () => ["clock.alarm.morning"],
    render(ctx) {
      const on = !!ctx.state.alarm;
      const state = on ? ctx.L("चालू", "On", "Chalu") : ctx.L("बंद", "Off", "Band");
      const row = ctx.button("clock.alarm.morning", {
        class: `k-alarm${on ? " is-on" : ""}`,
        label: ctx.L(`सुबह 5:00 का अलार्म, रोज़: ${state}`, `5:00 AM alarm, every day: ${state}`, `Subah 5:00 ka alarm, roz: ${state}`),
        "aria-pressed": on ? "true" : "false",
        onTap: () => ctx.set({ alarm: !on }),
      },
      h("span", { class: "k-alarm-text" },
        h("span", { class: "k-alarm-time" }, "5:00", h("small", {}, ctx.L(" सुबह", " AM", " subah"))),
        h("span", { class: "k-alarm-label" }, ctx.L("रोज़ · सुबह की सैर", "Every day · morning walk", "Roz · subah ki sair")),
        h("span", { class: "k-alarm-next" }, on
          ? ctx.L("कल सुबह बजेगा", "Rings tomorrow morning", "Kal subah bajega")
          : ctx.L("नहीं बजेगा", "Will not ring", "Nahin bajega"))),
      h("span", { class: "k-switch", "aria-hidden": "true" }, h("i")));
      return h("div", { class: "m-page" }, appBar(ctx, ctx.L("अलार्म", "Alarms", "Alarm")),
        h("div", { class: "k-list" }, row,
          h("p", { class: "k-note" }, icon("alarm"), ctx.L("स्विच छूकर अलार्म चालू या बंद करें", "Tap the switch to turn the alarm on or off", "Switch chhookar alarm chalu ya band karein"))));
    },
  },
};
