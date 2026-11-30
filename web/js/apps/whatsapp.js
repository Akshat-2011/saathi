// A generic chat app standing in for WhatsApp (labelled demo). Not the real app or its logo.
import { h, svgEl } from "../dom.js";
import { icon } from "../icons.js";
import { appBar, avatar } from "./common.js";
import { baseName, initialOf } from "../text.js";
import { PHOTOS } from "./photos.js";

const LAST = [
  ["खाना खा लिया?", "Did you eat?"],
  ["कल शाम को आऊँगी", "Coming tomorrow evening"],
  ["दवा याद से लेना", "Remember your tablets"],
];

const contactOf = (ctx) => (ctx.family?.contacts ?? []).find((c) => c.id === ctx.params.chat);

function chatView(ctx, { dim = false } = {}) {
  const c = contactOf(ctx);
  const sent = ctx.state.wa_sent && ctx.params.sentPhoto ? PHOTOS.find((p) => p.n === ctx.params.sentPhoto) : null;
  return h("div", { class: `m-page m-chat${dim ? " is-dim" : ""}`, inert: dim ? true : null },
    appBar(ctx, baseName(c?.name ?? ""), { extra: avatar(c?.name ?? "", initialOf(c?.name ?? "?"), "is-small") }),
    h("div", { class: "m-msgs" },
      h("p", { class: "m-msg is-in" }, ctx.L("नमस्ते! कैसे हो?", "Hello! How are you?")),
      h("p", { class: "m-msg is-out" }, ctx.L("ठीक हूँ बेटा", "I am fine")),
      sent ? h("div", { class: "m-msg is-out is-photo", "aria-label": ctx.L("भेजी गई फ़ोटो", "Sent photo") }, svgEl(sent.svg),
        h("span", { class: "m-msg-meta" }, ctx.L("भेजी गई", "Sent"), icon("check"))) : null),
    h("div", { class: "m-composer" },
      ctx.button("wa.attach", { class: "m-icon-btn", label: ctx.L("जोड़ें (क्लिप)", "Attach (paperclip)"), onTap: () => ctx.go("wa_attach") }, icon("clip")),
      h("span", { class: "m-input", "aria-hidden": "true" }, ctx.L("संदेश", "Message")),
      ctx.button("wa.camera", { class: "m-icon-btn", label: ctx.L("कैमरा", "Camera") }, icon("camera")),
      ctx.button("wa.voice", { class: "m-round is-green", label: ctx.L("आवाज़ संदेश", "Voice message") }, icon("mic"))));
}

export const screens = {
  wa_chats: {
    app: "whatsapp",
    ids: (family) => (family?.contacts ?? []).map((c) => `wa.chat.${c.id}`),
    render(ctx) {
      const contacts = ctx.family?.contacts ?? [];
      return h("div", { class: "m-page" },
        appBar(ctx, "WhatsApp", { back: false, tag: true }),
        h("div", { class: "m-list" }, contacts.map((c, i) =>
          ctx.button(`wa.chat.${c.id}`, {
            class: "m-row",
            label: c.name,
            onTap: () => { ctx.set({ wa_sent: false }, { render: false }); ctx.go("wa_chat", { chat: c.id, sentPhoto: null }); },
          },
          avatar(c.name, initialOf(c.name)),
          h("span", { class: "m-row-main" }, h("span", { class: "m-row-title" }, baseName(c.name)),
            h("span", { class: "m-row-sub" }, ctx.L(...LAST[i % LAST.length]))),
          h("span", { class: "m-row-time" }, ctx.L("कल", "Yesterday"))))));
    },
  },

  wa_chat: {
    app: "whatsapp",
    ids: () => ["wa.attach"],
    render: (ctx) => chatView(ctx),
  },

  wa_attach: {
    app: "whatsapp",
    ids: () => ["wa.attach.gallery"],
    render(ctx) {
      const opts = [
        ["wa.attach.document", "doc", "दस्तावेज़", "Document"],
        ["wa.attach.camera", "camera", "कैमरा", "Camera"],
        ["wa.attach.gallery", "photo", "गैलरी", "Gallery"],
        ["wa.attach.audio", "headphones", "ऑडियो", "Audio"],
      ];
      return h("div", { class: "m-stack" }, chatView(ctx, { dim: true }),
        h("div", { class: "m-attach" },
          h("div", { class: "m-attach-grid" }, opts.map(([id, ic, hi, en]) =>
            ctx.button(id, { class: "m-attach-opt", label: ctx.L(hi, en), onTap: id === "wa.attach.gallery" ? () => ctx.go("wa_gallery") : null },
              h("span", { class: "m-attach-ic" }, icon(ic)), h("span", {}, ctx.L(hi, en))))),
          ctx.button("wa.attach.close", { class: "m-text-btn", label: ctx.L("बंद करें", "Close"), onTap: () => ctx.back() }, ctx.L("बंद करें", "Close"))));
    },
  },

  wa_gallery: {
    app: "whatsapp",
    ids: () => PHOTOS.map((p) => `wa.photo.${p.n}`),
    render(ctx) {
      return h("div", { class: "m-page" }, appBar(ctx, ctx.L("गैलरी", "Gallery")),
        h("div", { class: "m-photos" }, PHOTOS.map((p) =>
          ctx.button(`wa.photo.${p.n}`, { class: "m-photo", label: ctx.L(p.hi, p.en), onTap: () => ctx.go("wa_preview", { photo: p.n }) }, svgEl(p.svg)))));
    },
  },

  wa_preview: {
    app: "whatsapp",
    ids: () => ["wa.send"],
    render(ctx) {
      const c = contactOf(ctx);
      const p = PHOTOS.find((x) => x.n === ctx.params.photo) ?? PHOTOS[0];
      return h("div", { class: "m-preview" },
        appBar(ctx, ctx.L("फ़ोटो भेजें", "Send photo")),
        h("div", { class: "m-preview-img" }, svgEl(p.svg)),
        h("div", { class: "m-preview-foot" },
          h("span", { class: "m-input", "aria-hidden": "true" }, ctx.L("कैप्शन जोड़ें…", "Add a caption…")),
          h("span", { class: "m-chip" }, baseName(c?.name ?? "")),
          ctx.button("wa.send", {
            class: "m-round is-green is-send",
            label: ctx.L("भेजें (हरा तीर)", "Send (green arrow)"),
            onTap: () => { ctx.set({ wa_sent: true }, { render: false }); ctx.backTo("wa_chat", { sentPhoto: p.n }); },
          }, icon("send"))));
    },
  },
};

