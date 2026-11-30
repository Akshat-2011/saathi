// Family setup: the helper fills this in once. Demo data only; saved in this browser.
import { h } from "./dom.js";
import { icon } from "./icons.js";
import { baseName } from "./text.js";
import { isValidTime } from "./reminders.js";

const T = {
  hi: {
    intro: "यह डेमो डेटा है। यहाँ लिखी हर चीज़ सिर्फ़ इसी ब्राउज़र में रहती है।",
    general: "सामान्य",
    language: "भाषा",
    rate: "बोलने की रफ़्तार",
    slow: "धीरे", fast: "तेज़",
    helper: "मदद बटन किसे फ़ोन करे",
    consent: "दवा का जवाब 30 मिनट तक न मिले तो परिवार को सूचना भेजें (डेमो)",
    contacts: "परिवार के नाम",
    name: "नाम", relation: "रिश्ता", spoken: "साथी कैसे बोले", aliases: "दूसरे नाम (कॉमा से अलग)",
    nameHl: "रोमन में नाम (Hinglish)", spokenHl: "रोमन में कैसे बोले",
    addContact: "नाम जोड़ें",
    places: "जगहें",
    address: "पता",
    addressHl: "रोमन में पता (Hinglish)",
    addPlace: "जगह जोड़ें",
    meds: "दवा के समय",
    medName: "दवा का नाम (जैसा घर में बोलते हैं)",
    times: "समय (जैसे 09:00, 21:00)",
    addMed: "दवा जोड़ें",
    remove: "हटाएँ",
    save: "सहेजें",
    reset: "डेमो डेटा वापस लाएँ",
    saved: "सहेज लिया।",
    savedNoStore: "सहेज लिया, पर यह ब्राउज़र याद नहीं रखेगा।",
    restored: "डेमो डेटा वापस आ गया।",
    badTime: "समय ऐसे लिखें: 09:00, 21:00",
    needName: "हर पंक्ति में नाम लिखें, या पंक्ति हटाएँ।",
  },
  hl: {
    intro: "Yeh demo data hai. Yahan likhi har cheez sirf isi browser mein rehti hai.",
    general: "Saamanya",
    language: "Bhasha",
    rate: "Bolne ki raftaar",
    slow: "dheere", fast: "tez",
    helper: "Madad button kise phone kare",
    consent: "Dawai ka jawab 30 minute tak na mile to parivar ko soochna bhejein (demo)",
    contacts: "Parivar ke naam",
    name: "Naam", relation: "Rishta", spoken: "Saathi kaise bole", aliases: "Doosre naam (comma se alag)",
    nameHl: "Roman mein naam", spokenHl: "Roman mein kaise bole",
    addContact: "Naam jodein",
    places: "Jagahein",
    address: "Pata",
    addressHl: "Roman mein pata",
    addPlace: "Jagah jodein",
    meds: "Dawai ke samay",
    medName: "Dawai ka naam (jaisa ghar mein bolte hain)",
    times: "Samay (jaise 09:00, 21:00)",
    addMed: "Dawai jodein",
    remove: "Hatayein",
    save: "Save karein",
    reset: "Demo data wapas laayein",
    saved: "Save ho gaya.",
    savedNoStore: "Save ho gaya, par yeh browser yaad nahin rakhega.",
    restored: "Demo data wapas aa gaya.",
    badTime: "Samay aise likhein: 09:00, 21:00",
    needName: "Har line mein naam likhein, ya line hatayein.",
  },
  en: {
    intro: "This is demo data. Everything here stays in this browser only.",
    general: "General",
    language: "Language",
    rate: "Speech speed",
    slow: "slow", fast: "fast",
    helper: "Who the Help button calls",
    consent: "Tell the family if a medicine reminder gets no answer for 30 minutes (demo)",
    contacts: "Family names",
    name: "Name", relation: "Relation", spoken: "How Saathi says it", aliases: "Other names (comma separated)",
    nameHl: "Name in Roman (Hinglish)", spokenHl: "How to say it, in Roman",
    addContact: "Add a name",
    places: "Places",
    address: "Address",
    addressHl: "Address in Roman (Hinglish)",
    addPlace: "Add a place",
    meds: "Medicine times",
    medName: "Medicine name (as the family says it)",
    times: "Times (like 09:00, 21:00)",
    addMed: "Add a medicine",
    remove: "Remove",
    save: "Save",
    reset: "Restore demo data",
    saved: "Saved.",
    savedNoStore: "Saved, but this browser will not remember it.",
    restored: "Demo data restored.",
    badTime: "Write times like 09:00, 21:00",
    needName: "Write a name in every row, or remove the row.",
  },
};

/** A status line in the setup's language ("saved", "savedNoStore", "restored"). */
export const setupMessage = (lang, key) => (T[lang] ?? T.hi)[key] ?? "";

const splitList = (s) => String(s ?? "").split(/[,،]/).map((x) => x.trim()).filter(Boolean);
const uniq = (a) => [...new Set(a.filter(Boolean))];

/** Aliases the intent matcher can find: typed aliases plus name, relation and spoken name. */
export function deriveAliases({ name, relation, spoken_name, aliases, name_hl }) {
  const base = baseName(name);
  const roman = baseName(name_hl ?? "");
  return uniq([...(aliases ?? []), base, base.split(" ")[0], relation, spoken_name, roman.toLowerCase()].map((x) => String(x ?? "").trim()));
}

/** Make any stored family safe to use: arrays present, ids unique, demo flag kept. */
export function normalizeFamily(f, fallback) {
  const src = f && Array.isArray(f.contacts) ? f : fallback;
  const fam = { ...fallback, ...src, demo: true };
  fam.contacts = (src.contacts ?? []).filter((c) => c?.name).map((c, i) => ({
    id: String(c.id || `contact_${i + 1}`), name: c.name, relation: c.relation ?? "", spoken_name: c.spoken_name || baseName(c.name),
    phone_masked: c.phone_masked ?? `98XXXXXX${String(i + 1).padStart(2, "0")}`, aliases: deriveAliases(c),
    name_hl: c.name_hl || "", spoken_name_hl: c.spoken_name_hl || baseName(c.name_hl ?? ""), relation_hl: c.relation_hl || "",
  }));
  fam.places = (src.places ?? []).filter((p) => p?.name).map((p, i) => ({
    id: String(p.id || `place_${i + 1}`), name: p.name, address: p.address ?? "", aliases: uniq([...(p.aliases ?? []), p.name, (p.name_hl ?? "").toLowerCase()]),
    name_hl: p.name_hl || "", address_hl: p.address_hl || "",
  }));
  fam.medicines = (src.medicines ?? []).filter((m) => m?.name).map((m, i) => ({
    id: String(m.id || `med_${i + 1}`), name: m.name, times: (m.times ?? []).filter(isValidTime),
  }));
  fam.speech_rate = Math.min(1.2, Math.max(0.6, Number(fam.speech_rate) || 0.85));
  fam.language = ["en", "hl"].includes(fam.language) ? fam.language : "hi";
  if (!fam.contacts.some((c) => c.id === fam.helper_contact_id)) fam.helper_contact_id = fam.contacts[0]?.id ?? null;
  fam.consent_alert_family = fam.consent_alert_family === true;
  return fam;
}

let seq = 0;
const freshId = (prefix, list) => {
  let id;
  do { id = `${prefix}_${Date.now().toString(36)}${(seq++).toString(36)}`; } while (list.some((x) => x.id === id));
  return id;
};

/** Render the setup form into `container`. onSave(family) returns true if it was persisted. */
export function renderSetup(container, family, { lang, onSave, onRestore, status: initialStatus = "" }) {
  const t = T[lang] ?? T.hi;
  let work = structuredClone(family);
  const status = h("p", { class: "f-status", role: "status", "aria-live": "polite" }, initialStatus);

  const field = (label, input, hint) => h("label", { class: "f-field" }, h("span", { class: "f-label" }, label), input, hint);
  const text = (name, value, attrs = {}) => h("input", { type: "text", name, value: value ?? "", autocomplete: "off", ...attrs });

  function readForm(form) {
    const fd = new FormData(form);
    const get = (k) => String(fd.get(k) ?? "").trim();
    work.language = ["en", "hl"].includes(get("language")) ? get("language") : "hi";
    work.speech_rate = Number(get("speech_rate")) || 0.85;
    work.helper_contact_id = get("helper") || null;
    work.consent_alert_family = fd.get("consent") === "on";
    work.contacts = work.contacts.map((c, i) => ({
      ...c, name: get(`c${i}.name`), relation: get(`c${i}.relation`), spoken_name: get(`c${i}.spoken`), aliases: splitList(get(`c${i}.aliases`)),
      name_hl: get(`c${i}.name_hl`), spoken_name_hl: get(`c${i}.spoken_hl`),
    }));
    work.places = work.places.map((p, i) => ({
      ...p, name: get(`p${i}.name`), address: get(`p${i}.address`), aliases: splitList(get(`p${i}.aliases`)),
      name_hl: get(`p${i}.name_hl`), address_hl: get(`p${i}.address_hl`),
    }));
    work.medicines = work.medicines.map((m, i) => ({ ...m, name: get(`m${i}.name`), timesText: get(`m${i}.times`), times: splitList(get(`m${i}.times`)) }));
  }

  function rowRemove(label, onClick) {
    return h("button", { type: "button", class: "f-remove", "aria-label": label, onclick: onClick }, icon("close"), h("span", {}, t.remove));
  }

  function draw() {
    const helperSelect = h("select", { name: "helper" },
      work.contacts.map((c) => h("option", { value: c.id, selected: c.id === work.helper_contact_id ? true : null }, c.name || "—")));
    const rate = h("input", { type: "range", name: "speech_rate", min: "0.6", max: "1.2", step: "0.05", value: String(work.speech_rate ?? 0.85) });
    const rateOut = h("output", { class: "f-out" }, `${Number(work.speech_rate ?? 0.85).toFixed(2)}×`);
    rate.addEventListener("input", () => { rateOut.textContent = `${Number(rate.valueAsNumber).toFixed(2)}×`; });

    const form = h("form", { class: "f-form", novalidate: true },
      h("p", { class: "f-intro" }, t.intro),

      h("fieldset", { class: "f-set" }, h("legend", {}, t.general),
        field(t.language, h("select", { name: "language" },
          h("option", { value: "hi", selected: work.language === "hi" ? true : null }, "हिंदी"),
          h("option", { value: "hl", selected: work.language === "hl" ? true : null }, "Hinglish"),
          h("option", { value: "en", selected: work.language === "en" ? true : null }, "English"))),
        h("div", { class: "f-field" }, h("span", { class: "f-label", id: "f-rate-l" }, t.rate),
          h("div", { class: "f-range" }, h("span", {}, t.slow), rate, h("span", {}, t.fast), rateOut)),
        field(t.helper, helperSelect),
        h("label", { class: "f-check" }, h("input", { type: "checkbox", name: "consent", checked: work.consent_alert_family ? true : null }), h("span", {}, t.consent))),

      h("fieldset", { class: "f-set" }, h("legend", {}, t.contacts),
        work.contacts.map((c, i) => h("div", { class: "f-row" },
          field(t.name, text(`c${i}.name`, c.name, { required: true })),
          field(t.relation, text(`c${i}.relation`, c.relation)),
          field(t.spoken, text(`c${i}.spoken`, c.spoken_name)),
          field(t.nameHl, text(`c${i}.name_hl`, c.name_hl, { lang: "en" })),
          field(t.spokenHl, text(`c${i}.spoken_hl`, c.spoken_name_hl, { lang: "en" })),
          field(t.aliases, text(`c${i}.aliases`, (c.aliases ?? []).join(", "))),
          rowRemove(`${t.remove}: ${c.name}`, () => { readForm(form); work.contacts.splice(i, 1); draw(); }))),
        h("button", { type: "button", class: "f-add", onclick: () => { readForm(form); work.contacts.push({ id: freshId("contact", work.contacts), name: "", relation: "", spoken_name: "", aliases: [] }); draw(); } }, icon("plus"), t.addContact)),

      h("fieldset", { class: "f-set" }, h("legend", {}, t.places),
        work.places.map((p, i) => h("div", { class: "f-row" },
          field(t.name, text(`p${i}.name`, p.name, { required: true })),
          field(t.address, text(`p${i}.address`, p.address)),
          field(t.nameHl, text(`p${i}.name_hl`, p.name_hl, { lang: "en" })),
          field(t.addressHl, text(`p${i}.address_hl`, p.address_hl, { lang: "en" })),
          field(t.aliases, text(`p${i}.aliases`, (p.aliases ?? []).join(", "))),
          rowRemove(`${t.remove}: ${p.name}`, () => { readForm(form); work.places.splice(i, 1); draw(); }))),
        h("button", { type: "button", class: "f-add", onclick: () => { readForm(form); work.places.push({ id: freshId("place", work.places), name: "", address: "", aliases: [] }); draw(); } }, icon("plus"), t.addPlace)),

      h("fieldset", { class: "f-set" }, h("legend", {}, t.meds),
        work.medicines.map((m, i) => h("div", { class: "f-row" },
          field(t.medName, text(`m${i}.name`, m.name, { required: true })),
          field(t.times, text(`m${i}.times`, m.timesText ?? (m.times ?? []).join(", "), { inputmode: "numeric", "aria-describedby": `m${i}-err` }),
            h("span", { class: "f-err", id: `m${i}-err` })),
          rowRemove(`${t.remove}: ${m.name}`, () => { readForm(form); work.medicines.splice(i, 1); draw(); }))),
        h("button", { type: "button", class: "f-add", onclick: () => { readForm(form); work.medicines.push({ id: freshId("med", work.medicines), name: "", times: [] }); draw(); } }, icon("plus"), t.addMed)),

      h("div", { class: "f-actions" },
        h("button", { type: "submit", class: "f-save" }, t.save),
        h("button", { type: "button", class: "f-reset", onclick: () => onRestore?.() }, t.reset)),
      status);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      readForm(form);
      let ok = true;
      form.querySelectorAll(".f-err").forEach((el) => { el.textContent = ""; });
      work.medicines.forEach((m, i) => {
        if (m.times.some((x) => !isValidTime(x)) || !m.times.length) {
          ok = false;
          form.querySelector(`#m${i}-err`).textContent = t.badTime;
        }
      });
      const blank = [...work.contacts, ...work.places, ...work.medicines].some((x) => !x.name);
      if (blank) ok = false;
      if (!ok) { status.textContent = blank ? t.needName : t.badTime; return; }
      const clean = { ...work, medicines: work.medicines.map(({ timesText, ...m }) => m) };
      const persisted = onSave?.(clean);
      if (persisted !== undefined) status.textContent = persisted === false ? t.savedNoStore : t.saved;
    });

    container.replaceChildren(form);
  }

  draw();
}
