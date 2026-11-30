// "सवारी" (demo): a generic ride app that stands in for a real one. Not Rapido: no name,
// logo or colours from it. Fares, driver and code are made up.
import { h, svgEl } from "../dom.js";
import { icon } from "../icons.js";
import { appBar } from "./common.js";

const FARES = { mandir: 48, hospital: 62, sabzi_mandi: 55 };
const fareFor = (id) => FARES[id] ?? 50 + ((String(id).length * 7) % 30);
export const DEMO_OTP = "4821";

const placeOf = (ctx) => (ctx.family?.places ?? []).find((p) => p.id === ctx.params.place);

const MAP = `<svg class="c-map-svg" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="360" height="200" fill="#e9ecef"/>
<g fill="#dfe3e7"><rect x="14" y="14" width="90" height="56" rx="4"/><rect x="128" y="14" width="110" height="56" rx="4"/><rect x="262" y="14" width="86" height="56" rx="4"/>
<rect x="14" y="94" width="90" height="92" rx="4"/><rect x="128" y="94" width="110" height="40" rx="4"/><rect x="262" y="94" width="86" height="92" rx="4"/><rect x="128" y="150" width="110" height="36" rx="4"/></g>
<g stroke="#ffffff" stroke-width="12" fill="none"><path d="M0 82H360M116 0V200M250 0V200M116 142H250"/></g>
<path d="M60 140 C 90 120 140 120 180 100 S 260 70 300 50" stroke="#5d6670" stroke-width="4" fill="none" stroke-dasharray="2 8" stroke-linecap="round"/>
</svg>`;

function map(ctx, { route = false } = {}) {
  return h("div", { class: "c-map" }, svgEl(MAP),
    h("span", { class: "c-dot", "aria-hidden": "true" }),
    route ? h("span", { class: "c-dest", "aria-hidden": "true" }, icon("pin")) : null,
    h("span", { class: "c-here" }, ctx.L("आप यहाँ हैं", "You are here")));
}

const bar = (ctx, title, back = true) =>
  appBar(ctx, title, { back, tag: true });

export const screens = {
  cab_home: {
    app: "cab",
    ids: () => ["cab.where_to"],
    render(ctx) {
      return h("div", { class: "m-page c-page" }, bar(ctx, ctx.L("सवारी", "Savari"), false), map(ctx),
        h("div", { class: "c-card" },
          ctx.button("cab.where_to", { class: "c-where", label: ctx.L("कहाँ जाना है?", "Where to?"), onTap: () => ctx.go("cab_search") },
            icon("search"), h("span", {}, ctx.L("कहाँ जाना है?", "Where to?"))),
          h("p", { class: "c-note" }, ctx.L("डेमो ऐप: कोई असली गाड़ी बुक नहीं होती", "Demo app: no real ride is booked"))));
    },
  },

  cab_search: {
    app: "cab",
    ids: (family) => (family?.places ?? []).map((p) => `cab.recent.${p.id}`),
    render(ctx) {
      const places = ctx.family?.places ?? [];
      return h("div", { class: "m-page c-page" }, bar(ctx, ctx.L("कहाँ जाना है?", "Where to?")),
        h("div", { class: "c-search", "aria-hidden": "true" }, icon("search"), h("span", {}, ctx.L("जगह खोजें", "Search a place"))),
        h("p", { class: "c-section" }, ctx.L("हाल की जगहें", "Recent places")),
        h("div", { class: "m-list" }, places.map((p) =>
          ctx.button(`cab.recent.${p.id}`, { class: "m-row", label: `${p.name}, ${p.address}`, onTap: () => ctx.go("cab_pickup", { place: p.id }) },
            h("span", { class: "m-row-icon" }, icon("pin")),
            h("span", { class: "m-row-main" }, h("span", { class: "m-row-title" }, p.name), h("span", { class: "m-row-sub" }, p.address))))));
    },
  },

  cab_pickup: {
    app: "cab",
    ids: () => ["cab.pickup_confirm"],
    render(ctx) {
      return h("div", { class: "m-page c-page" }, bar(ctx, ctx.L("पिकअप", "Pickup")), map(ctx),
        h("div", { class: "c-card" },
          h("p", { class: "c-label" }, ctx.L("पिकअप की जगह", "Pickup point")),
          h("p", { class: "c-value" }, icon("home"), ctx.L("घर · 12, नेहरू गली, डेमो नगर", "Home · 12 Nehru Lane, Demo Nagar")),
          ctx.button("cab.pickup_confirm", { class: "c-primary", label: ctx.L("पिकअप पक्का करें", "Confirm pickup"), onTap: () => ctx.go("cab_vehicle") },
            ctx.L("पिकअप पक्का करें", "Confirm pickup"))));
    },
  },

  cab_vehicle: {
    app: "cab",
    ids: () => ["cab.vehicle.auto"],
    render(ctx) {
      const fare = fareFor(ctx.params.place);
      const opt = (id, ic, hi, en, price, enabled) => ctx.button(id, {
        class: `c-vehicle${enabled ? "" : " is-off"}`,
        label: `${ctx.L(hi, en)} ₹${price}${enabled ? "" : ctx.L(", अभी नहीं मिलेगी", ", not available")}`,
        "aria-disabled": enabled ? null : "true",
        onTap: enabled ? () => ctx.go("cab_fare", { vehicle: "auto" }) : null,
      }, h("span", { class: "c-vehicle-ic" }, icon(ic)),
      h("span", { class: "m-row-main" }, h("span", { class: "m-row-title" }, ctx.L(hi, en)),
        h("span", { class: "m-row-sub" }, enabled ? ctx.L("3 सवारी · 4 मिनट दूर", "3 seats · 4 min away") : ctx.L("इस डेमो में नहीं", "Not in this demo"))),
      h("span", { class: "c-price" }, `₹${price}`));
      return h("div", { class: "m-page c-page" }, bar(ctx, ctx.L("गाड़ी चुनें", "Choose a ride")),
        h("div", { class: "m-list" },
          opt("cab.vehicle.bike", "bike", "बाइक", "Bike", Math.round(fare * 0.7), false),
          opt("cab.vehicle.auto", "auto", "ऑटो", "Auto", fare, true),
          opt("cab.vehicle.car", "car", "कार", "Car", fare * 2 + 20, false)));
    },
  },

  cab_fare: {
    app: "cab",
    ids: () => ["cab.fare", "cab.book"],
    render(ctx) {
      const p = placeOf(ctx);
      const fare = fareFor(ctx.params.place);
      return h("div", { class: "m-page c-page" }, bar(ctx, ctx.L("किराया", "Fare")),
        h("div", { class: "c-card c-summary" },
          h("p", { class: "c-label" }, ctx.L("कहाँ से", "From")),
          h("p", { class: "c-value" }, icon("home"), ctx.L("घर, डेमो नगर", "Home, Demo Nagar")),
          h("p", { class: "c-label" }, ctx.L("कहाँ तक", "To")),
          h("p", { class: "c-value" }, icon("pin"), p ? `${p.name} · ${p.address}` : "—"),
          h("div", { class: "c-fare-row" },
            h("span", {}, ctx.L("ऑटो · नकद", "Auto · cash")),
            h("span", { class: "c-fare", "data-a11y": "cab.fare", "data-role": "text", "data-label": ctx.L(`${fare} रुपये`, `${fare} rupees`) }, `₹${fare}`)),
          ctx.button("cab.book", { class: "c-primary", label: ctx.L("ऑटो बुक करें", "Book auto"), onTap: () => ctx.go("cab_booked") },
            ctx.L("ऑटो बुक करें", "Book auto"))));
    },
  },

  cab_booked: {
    app: "cab",
    ids: () => ["cab.driver", "cab.otp"],
    render(ctx) {
      return h("div", { class: "m-page c-page" }, bar(ctx, ctx.L("ऑटो आ रहा है", "Auto on the way"), false), map(ctx, { route: true }),
        h("div", { class: "c-card" },
          h("div", { class: "c-driver", "data-a11y": "cab.driver", "data-role": "text",
            "data-label": ctx.L("ड्राइवर रमेश जी, सफ़ेद ऑटो, 4 मिनट में पहुँचेंगे", "Driver Ramesh ji, white auto, arriving in 4 minutes") },
          h("span", { class: "c-vehicle-ic" }, icon("auto")),
          h("span", { class: "m-row-main" }, h("span", { class: "m-row-title" }, ctx.L("रमेश जी · सफ़ेद ऑटो", "Ramesh ji · white auto")),
            h("span", { class: "m-row-sub" }, ctx.L("4 मिनट में पहुँचेंगे", "Arriving in 4 min")))),
          h("div", { class: "c-otp", "data-a11y": "cab.otp", "data-role": "otp" },
            h("span", { class: "c-label" }, ctx.L("ड्राइवर को बताने वाला कोड", "Code for the driver")),
            h("span", { class: "c-otp-digits" }, DEMO_OTP.split("").join(" "))),
          ctx.button("cab.cancel", { class: "m-text-btn", label: ctx.L("सवारी रद्द करें", "Cancel ride"), onTap: () => ctx.home() }, ctx.L("सवारी रद्द करें", "Cancel ride"))));
    },
  },
};

