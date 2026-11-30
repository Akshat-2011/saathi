// Authored line icons: 24×24, 2px stroke, round caps and joins. No emoji, no brand marks.
const P = {
  phone: '<path d="M5.5 3.5h3l1.8 4.6-2.2 1.5a11 11 0 0 0 6.3 6.3l1.5-2.2 4.6 1.8v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 3.5 5.7a2 2 0 0 1 2-2.2z"/>',
  chat: '<path d="M12 3.6c4.7 0 8.5 3.3 8.5 7.4s-3.8 7.4-8.5 7.4c-1.1 0-2.2-.2-3.2-.5L4 19.8l1.4-4A7 7 0 0 1 3.5 11c0-4.1 3.8-7.4 8.5-7.4z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.8v2.7M12 18.5v2.7M2.8 12h2.7M18.5 12h2.7M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/>',
  torch: '<path d="M7.5 3h9v3.5L14 10.5V21h-4V10.5L7.5 6.5z"/><path d="M7.5 6.5h9M12 13.5v2.5"/>',
  auto: '<path d="M3.5 16.5V11a5.5 5.5 0 0 1 5.5-5.5h5.5l4 5h.5a1.5 1.5 0 0 1 1.5 1.5v4.5"/><path d="M10 5.5v5h8.5"/><path d="M3.5 16.5h1.5M9 16.5h6M19 16.5h1.5"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  wallet: '<path d="M5 7.5V6.5A2 2 0 0 1 7 4.5h9.5v3"/><rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M15.5 13.5h2"/>',
  mic: '<rect x="9" y="2.8" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.7M8.5 21.2h7"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2.5"/>',
  repeat: '<path d="M4.5 11.5A7.5 7.5 0 0 1 17.3 6.2L19.5 8.4"/><path d="M19.5 3.6v4.8h-4.8"/><path d="M19.5 12.5a7.5 7.5 0 0 1-12.8 5.3L4.5 15.6"/><path d="M4.5 20.4v-4.8h4.8"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M6 6l3.5 3.5M14.5 14.5L18 18M18 6l-3.5 3.5M9.5 14.5L6 18"/>',
  photo: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 3.5 3.5 2.5-2.5 5 5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  navBack: '<path d="M16 5.5L7.5 12l8.5 6.5z"/>',
  navHome: '<circle cx="12" cy="12" r="6.5"/>',
  navRecents: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  clip: '<path d="M19.5 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.3 3.3 0 0 1 4.7 4.7l-8.1 8.1a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4"/>',
  send: '<path d="M20.5 3.5L3.5 10.5l7 3 3 7z"/><path d="M10.5 13.5l10-10"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.5"/>',
  plane: '<path d="M10.6 3.6a1.4 1.4 0 0 1 2.8 0V9l7.1 4.1v2l-7.1-2.1v4.6l2.4 1.8V21L12 20.1 8.2 21v-1.6l2.4-1.8V13l-7.1 2.1v-2L10.6 9z"/>',
  alarm: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M4 5.5L6.5 3M20 5.5L17.5 3M7 20l-1.5 1.5M17 20l1.5 1.5"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5h4"/>',
  bellOff: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5h4M3.5 3.5l17 17"/>',
  data: '<path d="M8 20V5M4.5 8.5L8 5l3.5 3.5M16 4v15M12.5 15.5L16 19l3.5-3.5"/>',
  volume: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevronDown: '<path d="M6 9l6 6 6-6"/>',
  keyboard: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M7.5 14h9"/>',
  doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4" height="6" rx="1.5"/><rect x="16.5" y="14" width="4" height="6" rx="1.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  signal: '<path d="M5 19v-3M10 19v-6M15 19v-9M20 19V6"/>',
  battery: '<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21.5 11v2M6 11v2"/>',
  bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h4l4 7M10 9l-1.5-3H6M14 9l1.5-3h2"/>',
  car: '<path d="M4 16.5v-4l2-5.5h12l2 5.5v4"/><path d="M4 12.5h16M4 16.5h2M10 16.5h4M18 16.5h2"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/>',
  home: '<path d="M4 11l8-6.5 8 6.5"/><path d="M6 9.5V20h12V9.5"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2M20 14v6h-4M14 18v2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  dial: '<path d="M7 5h.01M12 5h.01M17 5h.01M7 10h.01M12 10h.01M17 10h.01M7 15h.01M12 15h.01M17 15h.01M12 20h.01"/>',
};

export function iconSvg(name, cls = "") {
  const body = P[name] ?? P.help;
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function icon(name, cls = "") {
  const t = document.createElement("template");
  t.innerHTML = iconSvg(name, cls);
  return t.content.firstElementChild;
}

export const ICON_NAMES = Object.keys(P);
