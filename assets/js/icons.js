import { esc, safeUrl } from "./util.js";
const S = (inner, fill = "none") =>
  `<svg viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
const T = (t, x = 12, y = 16.5, size = 11) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="currentColor" stroke="none" font-family="sans-serif">${t}</text>`;

export const ICONS = {
  home: S('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  user: S('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'),
  briefcase: S('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>'),
  graduation: S('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v6"/>'),
  cpu: S('<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'),
  wrench: S('<path d="M14.7 6.3a4 4 0 0 0 5 5L21 17l-4 4-5.7-1.3L3 11.4 6.4 8 12 9.5z" transform="scale(.9) translate(1.3 .3)"/>'),
  code: S('<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>'),
  terminal: S('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>'),
  network: S('<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v4M12 11.5l-6 5.5M12 11.5l6 5.5"/>'),
  server: S('<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>'),
  shield: S('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
  database: S('<ellipse cx="12" cy="5.5" rx="8" ry="2.8"/><path d="M4 5.5v13c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8v-13M4 12c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8"/>'),
  cloud: S('<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5 4 4 0 0 1 17.5 18z"/>'),
  wifi: S('<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><path d="M12 19.5h.01"/>'),
  camera: S('<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="3.8"/>'),
  film: S('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>'),
  palette: S('<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.2.3-2.3 1.6-2.3H17a4 4 0 0 0 4-4C21 6.8 17 3 12 3z"/><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01"/>'),
  type: S('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'),
  pen: S('<path d="M4 20l1-4L17 4l3 3L8 19z"/><path d="M14 7l3 3"/>'),
  gamepad: S('<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M15.5 11.5h.01M18 13.5h.01"/>'),
  book: S('<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5V4.5"/>'),
  award: S('<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>'),
  heart: S('<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/>'),
  star: S('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
  music: S('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  chat: S('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4"/>'),
  mail: S('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
  phone: S('<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>'),
  globe: S('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>'),
  link: S('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  pin: S('<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  grid: S('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  image: S('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>'),
  gift: S('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8c-3 0-4-4-1.5-4.5C13 3 12 8 12 8zm0 0c3 0 4-4 1.5-4.5C11 3 12 8 12 8z"/>'),
  rocket: S('<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M12 15l-3-3c1-4 4-8 11-9 0 7-5 10-8 12z"/><circle cx="15.5" cy="8.5" r="1.3"/>'),
  bolt: S('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
  play: S('<polygon points="7 4 20 12 7 20" fill="currentColor"/>'),
  pause: S('<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/>'),
  next: S('<polygon points="5 4 15 12 5 20" fill="currentColor"/><path d="M19 5v14"/>'),
  prev: S('<polygon points="19 4 9 12 19 20" fill="currentColor"/><path d="M5 5v14"/>'),
  shuffle: S('<path d="M3 7h3c5 0 6 10 11 10h4M3 17h3c1.6 0 2.8-.9 3.8-2.2M14 9c.9-1.2 2-2 3-2h4M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  repeat: S('<path d="M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3"/>'),
  volume: S('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
  mute: S('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>'),
  down: S('<path d="M6 9l6 6 6-6"/>'),
  up: S('<path d="M6 15l6-6 6 6"/>'),
  close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
  menu: S('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  send: S('<path d="M21 3L3 10.5l7 3 3 7z"/><path d="M10 13.5L21 3"/>'),
  external: S('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  download: S('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
  plus: S('<path d="M12 5v14M5 12h14"/>'),
  // Media sosial (bentuk sederhana, bukan logo resmi; pakai URL gambar bila ingin logo asli)
  instagram: S('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/>'),
  youtube: S('<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><polygon points="10 9 15.5 12 10 15" fill="currentColor"/>'),
  linkedin: S('<rect x="3" y="3" width="18" height="18" rx="3"/>' + T("in", 12, 16.2, 10.5)),
  github: S('<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="9" r="2.2"/><path d="M6 8.2v7.6M18 11.2c0 3-6 2-12 5"/>'),
  whatsapp: S('<path d="M3.5 20.5l1.3-4.6A8.5 8.5 0 1 1 8.300 19.300z"/><path d="M9 8.500c0 3.500 3 6.500 6.500 6.500l1-1.800-2.300-1-1 1c-1-.5-2-1.500-2.500-2.500l1-1-1-2.300z"/>'),
  telegram: S('<path d="M21 4L3 11l6 2.200L18 7l-7.500 7.500V19l3-3.200L18 19z"/>'),
  x: S('<path d="M4 4l16 16M20 4L4 20"/>'),
  facebook: S('<rect x="3" y="3" width="18" height="18" rx="3"/>' + T("f", 13, 19.5, 15)),
  tiktok: S('<path d="M14 3v11.500a3.500 3.500 0 1 1-3.500-3.500M14 3c.3 2.500 2 4.300 4.500 4.500"/>'),
  discord: S('<rect x="2.5" y="7" width="19" height="11" rx="5"/><circle cx="9" cy="12.500" r="1.200" fill="currentColor"/><circle cx="15" cy="12.500" r="1.200" fill="currentColor"/>'),
  sociabuzz: S('<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/>'),
};

export const ICON_KEYS = Object.keys(ICONS);
export const icon = (k) => ICONS[k] || ICONS.star;

const SOCIAL_HOSTS = [
  ["instagram.com", "instagram"], ["youtube.com", "youtube"], ["youtu.be", "youtube"],
  ["linkedin.com", "linkedin"], ["github.com", "github"], ["wa.me", "whatsapp"],
  ["whatsapp.com", "whatsapp"], ["t.me", "telegram"], ["telegram.", "telegram"],
  ["twitter.com", "x"], ["x.com", "x"], ["facebook.com", "facebook"], ["fb.com", "facebook"],
  ["tiktok.com", "tiktok"], ["discord", "discord"], ["sociabuzz", "sociabuzz"],
];
export function socialKey(x) {
  const u = (x.url || "").toLowerCase();
  const t = (x.title || "").toLowerCase();
  for (const [h, k] of SOCIAL_HOSTS) if (u.includes(h) || t === k) return k;
  if (u.startsWith("mailto:") || /mail/.test(t)) return "mail";
  if (u.startsWith("tel:")) return "phone";
  return "globe";
}

export const FALLBACK = {
  experience: "briefcase", education: "graduation", skills: "bolt", tools: "wrench",
  projects: "code", visual_projects: "palette", certifications: "award",
  gallery: "image", hobbies: "heart", social: "globe", music: "music",
};

/** Ikon dari kolom `icon`: kunci bawaan (mis. "github"), URL gambar, atau emoji/teks pendek. */
export function iconHTML(value, fallbackKey = "star") {
  const v = String(value || "").trim();
  if (/^https?:\/\//i.test(v))
    return `<img class="ic-img" src="${esc(safeUrl(v))}" alt="" loading="lazy" decoding="async">`;
  if (v && ICONS[v.toLowerCase()]) return ICONS[v.toLowerCase()];
  if (v) return `<span class="ic-text">${esc([...v].slice(0, 3).join(""))}</span>`;
  return icon(fallbackKey);
}
