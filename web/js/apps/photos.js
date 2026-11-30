// Demo gallery pictures: small authored scenes, no people, no real places.
const wrap = (body, label) =>
  `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}">${body}</svg>`;

export const PHOTOS = [
  { n: 1, hi: "गेंदे के फूल", en: "Marigolds", hl: "Gende ke phool", svg: wrap(
    '<rect width="100" height="100" fill="#3f6b3a"/><rect y="70" width="100" height="30" fill="#2f5230"/>' +
    '<g fill="#f2a516"><circle cx="30" cy="40" r="14"/><circle cx="66" cy="34" r="16"/><circle cx="52" cy="66" r="13"/></g>' +
    '<g fill="#e07b10"><circle cx="30" cy="40" r="7"/><circle cx="66" cy="34" r="8"/><circle cx="52" cy="66" r="6"/></g>', "Marigolds") },
  { n: 2, hi: "खेत पर सुबह", en: "Morning over a field", hl: "Khet par subah", svg: wrap(
    '<rect width="100" height="100" fill="#f6d9a8"/><circle cx="70" cy="42" r="14" fill="#f29a3a"/>' +
    '<path d="M0 62 Q30 52 60 60 T100 58 V100 H0z" fill="#7a9a4a"/><path d="M0 76 Q40 66 100 74 V100 H0z" fill="#5d7f37"/>', "Field") },
  { n: 3, hi: "दीया", en: "Lamp", hl: "Diya", svg: wrap(
    '<rect width="100" height="100" fill="#2a2140"/><ellipse cx="50" cy="70" rx="26" ry="9" fill="#b5652b"/>' +
    '<path d="M24 68 Q50 86 76 68" fill="#8f4a1e"/><path d="M50 36 C42 48 44 58 50 62 C56 58 58 48 50 36z" fill="#f7c34a"/>' +
    '<path d="M50 46 C47 52 48 57 50 59 C52 57 53 52 50 46z" fill="#fff2c2"/>', "Lamp") },
  { n: 4, hi: "चाय", en: "Tea", hl: "Chai", svg: wrap(
    '<rect width="100" height="100" fill="#d8c3a5"/><rect y="72" width="100" height="28" fill="#9c7a54"/>' +
    '<path d="M32 46h34v18a14 14 0 0 1-14 14h-6a14 14 0 0 1-14-14z" fill="#f4f1ea"/><path d="M66 52h5a6 6 0 0 1 0 12h-5" fill="none" stroke="#f4f1ea" stroke-width="4"/>' +
    '<rect x="34" y="48" width="30" height="6" fill="#a8652e"/>', "Tea") },
  { n: 5, hi: "पहाड़", en: "Hills", hl: "Pahad", svg: wrap(
    '<rect width="100" height="100" fill="#bcd6e8"/><path d="M0 72 L28 38 L50 62 L70 30 L100 66 V100 H0z" fill="#5d7488"/>' +
    '<path d="M0 84 Q50 70 100 82 V100 H0z" fill="#3d5468"/><path d="M64 38 L70 30 L76 39z" fill="#f4f7fa"/>', "Hills") },
  { n: 6, hi: "पतंग", en: "Kite", hl: "Patang", svg: wrap(
    '<rect width="100" height="100" fill="#9fd0e6"/><path d="M58 18 L78 40 L58 62 L38 40z" fill="#d6455d"/>' +
    '<path d="M58 18 V62 M38 40 H78" stroke="#7d1f30" stroke-width="2"/><path d="M58 62 Q50 76 60 86 T52 98" fill="none" stroke="#33485a" stroke-width="2"/>', "Kite") },
];
