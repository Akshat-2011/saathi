// "पेमेंट (डेमो)": a generic payments screen used only to show the safety block. The whole
// screen is marked sensitive, so the guide engine returns `blocked` here.
import { h } from "../dom.js";
import { icon } from "../icons.js";
import { appBar } from "./common.js";

export const screens = {
  upi_home: {
    app: "upi",
    sensitive: true,
    ids: () => ["upi.scan", "upi.send", "upi.balance"],
    render(ctx) {
      const act = (id, ic, hi, en) => ctx.button(id, { class: "u-act", label: ctx.L(hi, en) },
        h("span", { class: "u-act-ic" }, icon(ic)), h("span", {}, ctx.L(hi, en)));
      return h("div", { class: "m-page" }, appBar(ctx, ctx.L("पेमेंट", "Payments"), { back: false, tag: true }),
        h("div", { class: "u-grid" },
          act("upi.scan", "qr", "QR स्कैन करें", "Scan QR"),
          act("upi.send", "send", "पैसे भेजें", "Send money"),
          act("upi.balance", "wallet", "बैलेंस देखें", "Check balance")),
        h("p", { class: "u-lock" }, icon("lock"), ctx.L("PIN सिर्फ़ आप डालें। डेमो: कोई पैसा नहीं जाता।", "Only you enter the PIN. Demo: no money moves.")));
    },
  },
};
