import { supabase, isConfigured } from "./supabase.js";
import { loadAll, items, dataState } from "./data.js";
import { $, $$, esc, safeUrl, host, store, toast } from "./util.js";
import { icon, iconHTML, socialKey, FALLBACK } from "./icons.js";
import { api as player } from "./player.js";
import { mountChat } from "./chat.js";

/* ------------------------------------------------------------------ *
 * Peta halaman                                                        *
 * ------------------------------------------------------------------ */
export const PAGES = {
  home: { file: "index.html", label: "Beranda", icon: "home", group: "Mulai", desc: "Ringkasan dan pintu masuk ke semua halaman.", cat: null },
  about: { file: "about.html", label: "About", icon: "user", group: "Profil", desc: "Siapa saya dan apa yang saya pedulikan.", cat: "profile" },
  experience: { file: "experience.html", label: "Experience", icon: "briefcase", group: "Profil", desc: "Perjalanan pekerjaan dan pengalaman.", cat: "experience" },
  education: { file: "education.html", label: "Education", icon: "graduation", group: "Profil", desc: "Riwayat pendidikan.", cat: "education" },
  skills: { file: "skills.html", label: "Skills", icon: "bolt", group: "Keahlian", desc: "Kemampuan yang saya latih.", cat: "skills" },
  tools: { file: "tools.html", label: "Tools", icon: "wrench", group: "Keahlian", desc: "Perangkat yang saya gunakan.", cat: "tools" },
  projects: { file: "projects.html", label: "Project Teknologi", icon: "code", group: "Karya", desc: "Sistem, jaringan, dan pengembangan.", cat: "projects" },
  visual: { file: "visual-projects.html", label: "Project Visual", icon: "palette", group: "Karya", desc: "Desain dan karya visual.", cat: "visual_projects" },
  certificates: { file: "certificates.html", label: "Sertifikat", icon: "award", group: "Karya", desc: "Pelatihan dan pencapaian.", cat: "certifications" },
  gallery: { file: "gallery.html", label: "Gallery", icon: "image", group: "Karya", desc: "Foto dan dokumentasi.", cat: "gallery" },
  hobbies: { file: "hobbies.html", label: "Hobi", icon: "heart", group: "Personal", desc: "Minat di luar pekerjaan.", cat: "hobbies" },
  music: { file: "music.html", label: "Music", icon: "music", group: "Personal", desc: "Dengarkan musik sambil menjelajah.", cat: "music" },
  chat: { file: "chat.html", label: "Live Chat", icon: "chat", group: "Terhubung", desc: "Diskusi langsung dengan pengunjung lain.", cat: null },
  donate: { file: "donate.html", label: "Donate", icon: "gift", group: "Terhubung", desc: "Dukung perjalanan saya.", cat: null },
  contact: { file: "contact.html", label: "Contact", icon: "mail", group: "Terhubung", desc: "Hubungi saya.", cat: "social" },
};
const FILE_TO_KEY = Object.fromEntries(Object.entries(PAGES).map(([k, v]) => [v.file.replace(/\.html$/, ""), k]));
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function routeKey(pathname) {
  let p = pathname.replace(/\/+$/, "").split("/").pop().replace(/\.html$/, "");
  if (!p || p === "index") return "home";
  return FILE_TO_KEY[p] ? FILE_TO_KEY[p] : null;
}

/* ------------------------------------------------------------------ *
 * Builder kartu (foto + ikon)                                         *
 * ------------------------------------------------------------------ */
const badge = (x, fb) => `<span class="ic-badge">${iconHTML(x.icon, fb)}</span>`;
const links = (x, fileLabel = "Lihat file") =>
  (x.url ? `<a class="text-link" href="${safeUrl(x.url)}" target="_blank" rel="noopener">Buka tautan ↗</a>` : "") +
  (x.file_url && !/\.(mp3|ogg|wav|m4a|aac)($|\?)/i.test(x.file_url)
    ? `<a class="text-link" href="${safeUrl(x.file_url)}" target="_blank" rel="noopener">${fileLabel} ↗</a>` : "");

function media(x, fb) {
  if (x.image_url)
    return `<figure class="rc-media" data-zoom="${esc(safeUrl(x.image_url))}" data-cap="${esc(x.title)}"><img src="${esc(safeUrl(x.image_url))}" alt="${esc(x.title)}" loading="lazy" decoding="async"></figure>`;
  return `<figure class="rc-media rc-empty" aria-hidden="true">${icon(fb)}</figure>`;
}

function richCard(x, kind) {
  const fb = FALLBACK[kind] || "star";
  const isTl = kind === "experience" || kind === "education";
  const fileLabel = kind === "certifications" ? "Lihat sertifikat" : "Lihat file";
  return `<article class="rc rc-${kind}${isTl ? " rc-tl" : ""}">${media(x, fb)}${badge(x, fb)}<div class="rc-body">
    ${x.date_label ? `<span class="rc-tag">${esc(x.date_label)}</span>` : ""}
    <h3>${esc(x.title)}</h3>
    ${x.subtitle ? `<span class="rc-sub">${esc(x.subtitle)}</span>` : ""}
    ${x.location ? `<span class="rc-loc">${icon("pin")}${esc(x.location)}</span>` : ""}
    ${x.description ? `<p>${esc(x.description)}</p>` : ""}
    <div class="rc-links">${links(x, fileLabel)}</div></div></article>`;
}

function projectCard(x, kind) {
  const fb = FALLBACK[kind];
  return `<article class="project-card">
    <div class="project-image" ${x.image_url ? `data-zoom="${esc(safeUrl(x.image_url))}" data-cap="${esc(x.title)}"` : ""}>${x.image_url ? `<img src="${esc(safeUrl(x.image_url))}" alt="${esc(x.title)}" loading="lazy" decoding="async">` : `<span class="project-placeholder">${icon(fb)}</span>`}${badge(x, fb)}</div>
    <div class="project-info"><div class="project-meta"><span>${esc(x.subtitle || (kind === "projects" ? "PROJECT" : "VISUAL"))}</span><span>${esc(x.date_label || "")}</span></div>
    <h3>${esc(x.title)}</h3><p>${esc(x.description || "")}</p>${links(x, "Lihat file") ? `<div class="rc-links">${links(x, "Lihat file")}</div>` : ""}</div></article>`;
}

function galleryCard(x) {
  const vid = !x.image_url && x.file_url && /\.(mp4|webm)($|\?)/i.test(x.file_url);
  return `<article class="gallery-card" ${x.image_url ? `data-zoom="${esc(safeUrl(x.image_url))}" data-cap="${esc(x.title)}"` : ""}>${
    x.image_url ? `<img src="${esc(safeUrl(x.image_url))}" alt="${esc(x.title)}" loading="lazy" decoding="async">`
    : vid ? `<video src="${esc(safeUrl(x.file_url))}" controls preload="metadata"></video>` : `<div class="rc-empty gal-empty">${icon("image")}</div>`
  }<div class="gallery-caption">${esc(x.title)}</div></article>`;
}

function socialCard(x) {
  const key = x.icon ? x.icon : socialKey(x);
  const href = safeUrl(x.url || "");
  const label = x.subtitle || host(x.url) || (x.url || "").replace(/^(mailto:|tel:)/, "");
  return `<a class="social-card" href="${esc(href)}" ${/^https?:/i.test(href) ? 'target="_blank" rel="noopener"' : ""}>
    <span class="sc-media">${x.image_url ? `<img src="${esc(safeUrl(x.image_url))}" alt="" loading="lazy" decoding="async">` : ""}<span class="ic-badge">${iconHTML(key, "globe")}</span></span>
    <span class="sc-text"><b>${esc(x.title)}</b><small>${esc(label)}</small></span><span class="sc-go" aria-hidden="true">↗</span></a>`;
}

function trackCard(x) {
  return `<button type="button" class="track-card" data-track="${esc(x.id)}" aria-label="Putar ${esc(x.title)}">
    <span class="tr-cover">${x.image_url ? `<img src="${esc(safeUrl(x.image_url))}" alt="" loading="lazy" decoding="async">` : `<span class="tr-ph">${icon("music")}</span>`}
    <span class="tr-play">${icon("play")}</span><i class="pl-eq" aria-hidden="true"><b></b><b></b><b></b></i></span>
    <span class="tr-info"><b>${esc(x.title)}</b><small>${esc(x.subtitle || "")}</small></span>${badge(x, "music")}</button>`;
}

function miniCard(x, kind, page) {
  const fb = FALLBACK[kind];
  return `<a class="mini-card" href="${PAGES[page].file}" data-nav>${x.image_url ? `<img src="${esc(safeUrl(x.image_url))}" alt="${esc(x.title)}" loading="lazy" decoding="async">` : `<span class="mini-ph">${icon(fb)}</span>`}${badge(x, fb)}<span class="mini-t"><b>${esc(x.title)}</b><small>${esc(x.subtitle || x.date_label || "")}</small></span></a>`;
}

const EMPTY = {
  experience: "Belum ada pengalaman.", education: "Belum ada riwayat pendidikan.", skills: "Belum ada skill.",
  tools: "Belum ada tools.", projects: "Belum ada proyek.", visual_projects: "Belum ada proyek visual.",
  certifications: "Belum ada sertifikat.", gallery: "Belum ada foto atau video.", hobbies: "Belum ada hobi.",
  social: "Belum ada tautan kontak.", music: "Belum ada musik.",
};
const emptyHTML = (cat) =>
  `<p class="empty-state">${dataState.error === "not-configured" ? "Supabase belum dikonfigurasi." : EMPTY[cat] || "Belum ada konten."}</p>`;

/* ------------------------------------------------------------------ *
 * Renderer per jenis                                                  *
 * ------------------------------------------------------------------ */
const RENDER = {
  rich(el, cat) { const l = items(cat); el.innerHTML = l.map((x) => richCard(x, cat)).join("") || emptyHTML(cat); },
  project(el, cat) { const l = items(cat); el.innerHTML = l.map((x) => projectCard(x, cat)).join("") || emptyHTML(cat); },
  gallery(el) { const l = items("gallery"); el.innerHTML = l.map(galleryCard).join("") || emptyHTML("gallery"); },
  social(el) { const l = items("social"); el.innerHTML = l.map(socialCard).join("") || emptyHTML("social"); },
  music(el) {
    const l = items("music").filter((x) => x.file_url);
    el.innerHTML = l.map(trackCard).join("") || emptyHTML("music");
    const sync = () => {
      const cur = player.current;
      $$(".track-card", el).forEach((c) => {
        const on = cur && c.dataset.track === cur.id;
        c.classList.toggle("is-current", !!on);
        c.classList.toggle("is-playing", !!on && player.playing);
      });
    };
    sync();
    return player.subscribe(sync);
  },
  strip(el, cat) {
    const page = Object.keys(PAGES).find((k) => PAGES[k].cat === cat);
    const l = items(cat).slice(0, 10);
    el.innerHTML = l.map((x) => miniCard(x, cat, page)).join("") || emptyHTML(cat);
  },
  about(el) {
    const p = items("profile")[0] || {};
    const name = p.title || "Eurico Daru Lumintang";
    const role = p.subtitle || "IT Enthusiast · Network Technician · Informatics Student";
    const loc = p.location || "Jakarta, Indonesia";
    const desc = p.description || "Saya tertarik pada teknologi, jaringan komputer, pengembangan sistem, dan dunia visual.";
    const short = desc.length > 260 ? desc.slice(0, 257).trimEnd() + "…" : desc;
    const pic = p.image_url ? `<img src="${esc(safeUrl(p.image_url))}" alt="Foto profil" loading="lazy" decoding="async">` : `<span class="sum-avatar-ph">E<i>.</i></span>`;
    el.innerHTML = `<a class="sum-about" href="about.html" data-nav>
      <span class="sum-avatar">${pic}</span>
      <span class="sum-about-body"><small class="sum-role">${esc(role)}</small><b>${esc(name)}</b>
      <span class="rc-loc">${icon("pin")}${esc(loc)}</span><p>${esc(short)}</p></span></a>`;
  },
  list(el, cat) {
    const page = Object.keys(PAGES).find((k) => PAGES[k].cat === cat);
    const l = items(cat).slice(0, 3);
    el.innerHTML = l.map((x) => `<a class="sum-row" href="${PAGES[page].file}" data-nav><span class="ic-badge">${iconHTML(x.icon, FALLBACK[cat])}</span>
      <span class="sum-t"><b>${esc(x.title)}</b><small>${esc([x.subtitle, x.date_label].filter(Boolean).join(" · "))}</small></span></a>`).join("") || emptyHTML(cat);
    if (items(cat).length > l.length) el.insertAdjacentHTML("beforeend", `<a class="sum-more" href="${PAGES[page].file}" data-nav>+${items(cat).length - l.length} lainnya →</a>`);
  },
  chips(el, cat) {
    const page = Object.keys(PAGES).find((k) => PAGES[k].cat === cat);
    const all = items(cat), l = all.slice(0, 12);
    el.innerHTML = l.map((x) => `<a class="chip" href="${PAGES[page].file}" data-nav><span class="chip-ic">${iconHTML(x.icon, FALLBACK[cat])}</span>${esc(x.title)}</a>`).join("") || emptyHTML(cat);
    if (all.length > l.length) el.insertAdjacentHTML("beforeend", `<a class="chip chip-more" href="${PAGES[page].file}" data-nav>+${all.length - l.length}</a>`);
  },
  "social-sm"(el) { const l = items("social").slice(0, 4); el.innerHTML = l.map(socialCard).join("") || emptyHTML("social"); },
  tiles(el) {
    el.innerHTML = Object.entries(PAGES).filter(([k]) => k !== "home").map(([k, p]) => {
      const list = p.cat && p.cat !== "profile" ? items(p.cat) : [];
      const thumbs = list.filter((x) => x.image_url).slice(0, 3)
        .map((x) => `<img src="${esc(safeUrl(x.image_url))}" alt="" loading="lazy" decoding="async">`).join("");
      const count = p.cat && p.cat !== "profile" ? `<span class="tile-n">${list.length}</span>` : "";
      return `<a class="tile" href="${p.file}" data-nav><span class="ic-badge">${icon(p.icon)}</span>${count}<b>${esc(p.label)}</b><small>${esc(p.desc)}</small>${thumbs ? `<span class="tile-thumbs">${thumbs}</span>` : ""}</a>`;
    }).join("");
  },
  stats(el) {
    const defs = [["projects", "Project Teknologi"], ["visual_projects", "Project Visual"], ["certifications", "Sertifikat"], ["music", "Lagu"]];
    el.innerHTML = defs.map(([c, l]) => `<div class="stat-tile"><strong data-count="${items(c).length}">0</strong><span>${l}</span></div>`).join("");
    $$("[data-count]", el).forEach((n) => {
      const to = Number(n.dataset.count) || 0;
      if (reduceMotion || to === 0) { n.textContent = to; return; }
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / 900);
        n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1 && n.isConnected) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  },
  teaser(el) {
    const l = items("music").filter((x) => x.file_url).slice(0, 4);
    el.innerHTML = l.length
      ? l.map(trackCard).join("")
      : emptyHTML("music");
    const sync = () => {
      const cur = player.current;
      $$(".track-card", el).forEach((c) => {
        const on = cur && c.dataset.track === cur.id;
        c.classList.toggle("is-current", !!on);
        c.classList.toggle("is-playing", !!on && player.playing);
      });
    };
    sync();
    return player.subscribe(sync);
  },
  chat(el) { return mountChat(el); },
  profile(el) { renderProfile(items("profile")[0]); },
};

function setText(sel, v) { const e = $(sel); if (e && v) e.textContent = v; }
function renderProfile(p) {
  if (p) {
    setText("#heroName", p.title);
    setText("#heroRole", p.subtitle);
    setText("#heroDesc", p.description);
    setText("#aboutText", p.description);
    setText("#aboutName", p.title);
    setText("#aboutRole", p.subtitle);
    setText("#heroLocation", p.location);
    setText("#aboutLocation", p.location);
    if (p.image_url) {
      const src = safeUrl(p.image_url);
      const hero = $("#heroAvatar");
      if (hero) hero.innerHTML = `<img src="${esc(src)}" alt="Foto profil">`;
      const ab = $("#aboutPhoto");
      if (ab) { ab.innerHTML = `<img src="${esc(src)}" alt="Foto profil">`; ab.dataset.zoom = src; ab.dataset.cap = p.title || ""; }
    }
    if (p.file_url) setCv(p.file_url);
  }
  const cv = items("cv")[0];
  if (cv && cv.file_url) setCv(cv.file_url);
}
function setCv(url) {
  ["#heroCv", "#aboutCv"].forEach((s) => {
    const a = $(s);
    if (!a) return;
    a.href = safeUrl(url); a.target = "_blank"; a.rel = "noopener"; a.textContent = "Download CV ↗";
  });
}

/* ------------------------------------------------------------------ *
 * Form kontak                                                         *
 * ------------------------------------------------------------------ */
function bindContact() {
  const form = $("#contactForm");
  if (!form || form.dataset.bound) return;
  form.dataset.bound = "1";
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = $("#contactStatus");
    if (!isConfigured) { status.textContent = "Form kontak belum aktif. Silakan hubungi melalui media sosial."; return; }
    const f = new FormData(form);
    status.textContent = "Mengirim pesan...";
    const { error } = await supabase.from("messages").insert({ name: f.get("name"), email: f.get("email"), message: f.get("message") });
    if (error) { status.textContent = "Pesan belum terkirim. Coba lagi nanti."; console.error(error); }
    else { status.textContent = "Pesan berhasil dikirim. Terima kasih!"; form.reset(); }
  });
}

/* ------------------------------------------------------------------ *
 * Halaman: render + siklus hidup                                      *
 * ------------------------------------------------------------------ */
let cleanups = [];
let navToken = 0;

async function initPage() {
  cleanups.forEach((fn) => { try { fn(); } catch {} });
  cleanups = [];
  const app = $("#app");
  const key = app ? app.dataset.page : "home";
  setActiveNav(key);
  bindContact();
  $$("[data-ic]").forEach((e) => { e.innerHTML = icon(e.dataset.ic); });
  $$("[data-ic-tile]").forEach((e) => {
    if (!e.querySelector(".ic-badge")) e.insertAdjacentHTML("afterbegin", `<span class="ic-badge">${icon(e.dataset.icTile)}</span>`);
  });
  const year = $("#year"); if (year) year.textContent = new Date().getFullYear();
  await loadAll();
  if (!$("#app") || $("#app").dataset.page !== key) return; // sudah pindah halaman
  $$("[data-render]").forEach((el) => {
    const [type, arg] = el.dataset.render.split(":");
    const fn = RENDER[type];
    if (!fn) return;
    try { const c = fn(el, arg); if (typeof c === "function") cleanups.push(c); } catch (err) { console.error(err); }
  });
  renderProfile(items("profile")[0]);
  if (!player.tracks.length) player.setTracks(items("music"));
  if (window.lvRescan) window.lvRescan();
}

function setActiveNav(key) {
  $$("#mainNav a, .menu-item").forEach((a) => {
    const on = a.dataset.key === key;
    a.classList.toggle("is-active", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  const act = $("#mainNav a.is-active");
  if (act) {
    const nav = act.parentElement;
    nav.scrollTo({ left: act.offsetLeft - nav.clientWidth / 2 + act.clientWidth / 2, behavior: reduceMotion ? "auto" : "smooth" });
  }
}

/* ------------------------------------------------------------------ *
 * Menu penuh (semua halaman)                                          *
 * ------------------------------------------------------------------ */
function buildMenu() {
  const groups = {};
  Object.entries(PAGES).forEach(([k, p]) => (groups[p.group] ||= []).push([k, p]));
  const ov = document.createElement("div");
  ov.id = "menuOverlay";
  ov.className = "menu-overlay";
  ov.hidden = true;
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", "Menu situs");
  ov.innerHTML = `<div class="menu-panel"><div class="menu-head"><span class="section-index">NAVIGASI / SEMUA HALAMAN</span><button type="button" class="icon-button" id="menuClose" aria-label="Tutup menu">${icon("close")}</button></div>
    <div class="menu-groups">${Object.entries(groups).map(([g, list]) => `<div class="menu-group"><h3>${g}</h3>${list.map(([k, p]) => `<a class="menu-item" data-key="${k}" data-nav href="${p.file}"><span class="ic-badge">${icon(p.icon)}</span><span><b>${esc(p.label)}</b><small>${esc(p.desc)}</small></span></a>`).join("")}</div>`).join("")}</div></div>`;
  document.body.appendChild(ov);
  const btn = $("#menuBtn");
  let opener = null;
  const open = () => { opener = document.activeElement; ov.hidden = false; requestAnimationFrame(() => ov.classList.add("open")); document.documentElement.classList.add("lv-lock"); btn?.setAttribute("aria-expanded", "true"); $("#menuClose").focus({ preventScroll: true }); };
  const close = () => { ov.classList.remove("open"); document.documentElement.classList.remove("lv-lock"); btn?.setAttribute("aria-expanded", "false"); setTimeout(() => (ov.hidden = true), reduceMotion ? 0 : 240); if (opener && opener.focus) opener.focus({ preventScroll: true }); };
  btn?.addEventListener("click", open);
  $("#menuClose").addEventListener("click", close);
  ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest("a")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !ov.hidden) close(); });
}

/* ------------------------------------------------------------------ *
 * Navigasi halus: ganti isi #app tanpa memuat ulang (musik tetap main) *
 * ------------------------------------------------------------------ */
async function go(url, push = true) {
  const token = ++navToken;
  const u = new URL(url, location.href);
  const app = $("#app");
  try {
    app.classList.add("page-out");
    const [res] = await Promise.all([fetch(u.pathname + u.search, { credentials: "same-origin" }), new Promise((r) => setTimeout(r, reduceMotion ? 0 : 140))]);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const doc = new DOMParser().parseFromString(await res.text(), "text/html");
    const next = doc.querySelector("#app");
    if (!next) throw new Error("no #app");
    if (token !== navToken) return;
    app.innerHTML = next.innerHTML;
    app.dataset.page = next.dataset.page;
    document.title = doc.title;
    const md = doc.querySelector('meta[name="description"]');
    const cur = document.querySelector('meta[name="description"]');
    if (md && cur) cur.setAttribute("content", md.getAttribute("content"));
    if (push) history.pushState({}, "", u.pathname + u.search + u.hash);
    if (u.hash && $(u.hash)) $(u.hash).scrollIntoView(); else window.scrollTo(0, 0);
    app.classList.remove("page-out");
    app.classList.add("page-in");
    setTimeout(() => app.classList.remove("page-in"), 400);
    initPage();
  } catch (err) {
    console.warn("Navigasi halus gagal, memuat biasa:", err);
    location.href = u.href;
  }
}

document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest("a[href]");
  if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin) return;
  if (u.pathname === location.pathname && u.hash) return;
  const key = routeKey(u.pathname);
  if (!key) return;
  e.preventDefault();
  if (u.pathname === location.pathname && !u.hash) { window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); return; }
  go(u.href);
});
window.addEventListener("popstate", () => go(location.href, false));

// tombol putar di kartu lagu
document.addEventListener("click", (e) => {
  const t = e.target.closest && e.target.closest("[data-track]");
  if (t) player.play(t.dataset.track);
  const all = e.target.closest && e.target.closest("[data-play-all]");
  if (all) player.playAll(all.dataset.playAll === "shuffle");
});

buildMenu();
loadAll().then(() => {
  player.setTracks(items("music"));
});
initPage();
