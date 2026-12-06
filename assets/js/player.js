import { $, esc, safeUrl, fmtTime, store, toast } from "./util.js";
import { icon } from "./icons.js";

/* Pemutar musik global. Dibuat sekali dan tetap hidup saat pindah halaman
   (navigasi halus di site.js), jadi musik tidak berhenti. */
const KEY = "ed_player_v1";
const audio = new Audio();
audio.preload = "metadata";

const P = {
  tracks: [],
  i: -1,
  shuffle: false,
  repeat: "off", // off | all | one
  vol: 0.8,
  collapsed: false,
  errors: 0,
  resumeAt: 0,
};
const listeners = new Set();
let bar = null;
let lastSave = 0;

const saved = store.get(KEY, {}) || {};
if (typeof saved.vol === "number") P.vol = Math.min(1, Math.max(0, saved.vol));
P.shuffle = !!saved.shuffle;
if (["off", "all", "one"].includes(saved.repeat)) P.repeat = saved.repeat;
P.collapsed = !!saved.collapsed;
audio.volume = P.vol;

const cur = () => P.tracks[P.i] || null;
const emit = () => listeners.forEach((fn) => fn(api));
function persist(force = false) {
  const now = Date.now();
  if (!force && now - lastSave < 2500) return;
  lastSave = now;
  const t = cur();
  store.set(KEY, {
    id: t ? t.id : null,
    t: audio.currentTime || 0,
    vol: P.vol,
    shuffle: P.shuffle,
    repeat: P.repeat,
    collapsed: P.collapsed,
  });
}

function setSrc(i, autoplay) {
  const t = P.tracks[i];
  if (!t) return;
  P.i = i;
  audio.src = safeUrl(t.file_url);
  if (P.resumeAt > 0) {
    const at = P.resumeAt;
    P.resumeAt = 0;
    audio.addEventListener("loadedmetadata", () => { if (at < (audio.duration || 0) - 1) audio.currentTime = at; }, { once: true });
  }
  updateBar();
  updateMediaSession();
  if (autoplay) {
    audio.play().catch(() => {
      // browser menolak autoplay atau file gagal; tombol play tetap bisa dipakai
      emit();
    });
  }
  emit();
  persist(true);
}

function pickNext(dir = 1) {
  const n = P.tracks.length;
  if (!n) return -1;
  if (P.shuffle && n > 1) {
    let r;
    do r = Math.floor(Math.random() * n);
    while (r === P.i);
    return r;
  }
  return (P.i + dir + n) % n;
}

export const api = {
  get tracks() { return P.tracks; },
  get current() { return cur(); },
  get playing() { return !audio.paused && !audio.ended; },
  get shuffle() { return P.shuffle; },
  get repeat() { return P.repeat; },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  setTracks(list) {
    const prevId = cur() ? cur().id : saved.id;
    P.tracks = list.filter((x) => x.file_url && safeUrl(x.file_url) !== "#");
    if (!P.tracks.length) { if (bar) bar.hidden = true; document.body.classList.remove("has-player"); return; }
    let idx = P.tracks.findIndex((x) => x.id === prevId);
    if (idx < 0) idx = 0;
    if (!audio.src || P.i < 0) {
      P.resumeAt = saved.id === P.tracks[idx].id ? Number(saved.t) || 0 : 0;
      setSrc(idx, false);
    } else P.i = idx;
    buildBar();
    updateBar();
    emit();
  },
  play(id) {
    const idx = P.tracks.findIndex((x) => x.id === id);
    if (idx < 0) return;
    if (idx === P.i && audio.src) { api.toggle(); return; }
    P.errors = 0;
    setSrc(idx, true);
  },
  playAll(shuffle = false) {
    if (!P.tracks.length) return;
    P.shuffle = shuffle;
    P.errors = 0;
    setSrc(shuffle ? Math.floor(Math.random() * P.tracks.length) : 0, true);
  },
  toggle() {
    if (!cur()) return;
    if (audio.paused) audio.play().catch(() => toast("Musik tidak bisa diputar. Coba lagi."));
    else audio.pause();
  },
  next() { const n = pickNext(1); if (n >= 0) { P.errors = 0; setSrc(n, true); } },
  prev() {
    if (audio.currentTime > 4) { audio.currentTime = 0; return; }
    const n = pickNext(-1);
    if (n >= 0) { P.errors = 0; setSrc(n, true); }
  },
};

audio.addEventListener("play", () => { updateBar(); emit(); });
audio.addEventListener("pause", () => { updateBar(); emit(); persist(true); });
audio.addEventListener("ended", () => {
  if (P.repeat === "one") { audio.currentTime = 0; audio.play().catch(() => {}); return; }
  const last = P.i === P.tracks.length - 1 && !P.shuffle;
  if (last && P.repeat === "off") { updateBar(); emit(); return; }
  api.next();
});
audio.addEventListener("error", () => {
  const t = cur();
  P.errors++;
  toast("File musik tidak bisa dimuat" + (t ? `: ${t.title}` : "."));
  if (P.errors < P.tracks.length && P.tracks.length > 1) api.next();
  else { updateBar(); emit(); }
});
audio.addEventListener("timeupdate", () => { progress(); persist(); });
audio.addEventListener("loadedmetadata", progress);
audio.addEventListener("durationchange", progress);
window.addEventListener("pagehide", () => persist(true));

function updateMediaSession() {
  if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
  const t = cur();
  if (!t) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title,
      artist: t.subtitle || "",
      artwork: t.image_url ? [{ src: safeUrl(t.image_url) }] : [],
    });
    navigator.mediaSession.setActionHandler("play", () => api.toggle());
    navigator.mediaSession.setActionHandler("pause", () => api.toggle());
    navigator.mediaSession.setActionHandler("nexttrack", () => api.next());
    navigator.mediaSession.setActionHandler("previoustrack", () => api.prev());
  } catch {}
}

function buildBar() {
  if (bar) { bar.hidden = false; document.body.classList.add("has-player"); return; }
  bar = document.createElement("div");
  bar.id = "plBar";
  bar.className = "pl";
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Pemutar musik");
  bar.innerHTML = `
    <button class="pl-fab" id="plFab" type="button" aria-label="Buka pemutar musik">${icon("music")}<i class="pl-eq" aria-hidden="true"><b></b><b></b><b></b></i></button>
    <div class="pl-main">
      <a class="pl-cover" href="music.html" aria-label="Buka halaman Music"><img id="plImg" alt="" hidden><span id="plNoImg">${icon("music")}</span></a>
      <div class="pl-meta"><b id="plTitle">—</b><small id="plArtist"></small></div>
      <div class="pl-ctrl">
        <button type="button" id="plShuffle" class="pl-btn pl-sm" aria-label="Acak" aria-pressed="false">${icon("shuffle")}</button>
        <button type="button" id="plPrev" class="pl-btn" aria-label="Sebelumnya">${icon("prev")}</button>
        <button type="button" id="plPlay" class="pl-btn pl-play" aria-label="Putar">${icon("play")}</button>
        <button type="button" id="plNext" class="pl-btn" aria-label="Berikutnya">${icon("next")}</button>
        <button type="button" id="plRepeat" class="pl-btn pl-sm" aria-label="Ulangi: mati">${icon("repeat")}</button>
      </div>
      <div class="pl-prog"><span id="plCur">0:00</span><input id="plSeek" type="range" min="0" max="1000" value="0" aria-label="Posisi lagu"><span id="plDur">0:00</span></div>
      <div class="pl-vol"><button type="button" id="plMute" class="pl-btn pl-sm" aria-label="Volume">${icon("volume")}</button><input id="plVol" type="range" min="0" max="100" value="80" aria-label="Volume"></div>
      <button type="button" id="plMin" class="pl-btn pl-sm pl-min" aria-label="Kecilkan pemutar">${icon("down")}</button>
    </div>`;
  document.body.appendChild(bar);
  document.body.classList.add("has-player");
  const $b = (s) => bar.querySelector(s);
  $b("#plPlay").addEventListener("click", () => api.toggle());
  $b("#plNext").addEventListener("click", () => api.next());
  $b("#plPrev").addEventListener("click", () => api.prev());
  $b("#plShuffle").addEventListener("click", () => { P.shuffle = !P.shuffle; updateBar(); persist(true); emit(); });
  $b("#plRepeat").addEventListener("click", () => {
    P.repeat = P.repeat === "off" ? "all" : P.repeat === "all" ? "one" : "off";
    updateBar(); persist(true);
  });
  const seek = $b("#plSeek");
  let seeking = false;
  seek.addEventListener("input", () => {
    seeking = true;
    if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration;
  });
  seek.addEventListener("change", () => { seeking = false; });
  bar._seeking = () => seeking;
  const vol = $b("#plVol");
  vol.value = Math.round(P.vol * 100);
  vol.addEventListener("input", () => {
    P.vol = vol.value / 100;
    audio.volume = P.vol;
    audio.muted = false;
    updateBar();
    persist(true);
  });
  $b("#plMute").addEventListener("click", () => { audio.muted = !audio.muted; updateBar(); });
  $b("#plMin").addEventListener("click", () => setCollapsed(true));
  $b("#plFab").addEventListener("click", () => setCollapsed(false));
  setCollapsed(P.collapsed, false);
}

function setCollapsed(v, save = true) {
  P.collapsed = v;
  if (bar) bar.classList.toggle("is-min", v);
  document.body.classList.toggle("player-min", v);
  if (save) persist(true);
}

function progress() {
  if (!bar) return;
  const d = audio.duration || 0;
  const seek = bar.querySelector("#plSeek");
  if (!bar._seeking || !bar._seeking()) seek.value = d ? Math.round((audio.currentTime / d) * 1000) : 0;
  seek.style.setProperty("--p", (d ? (audio.currentTime / d) * 100 : 0) + "%");
  bar.querySelector("#plCur").textContent = fmtTime(audio.currentTime);
  bar.querySelector("#plDur").textContent = fmtTime(d);
}

function updateBar() {
  if (!bar) return;
  const t = cur();
  const q = (s) => bar.querySelector(s);
  q("#plTitle").textContent = t ? t.title : "—";
  q("#plArtist").textContent = t ? t.subtitle || "" : "";
  const img = q("#plImg");
  if (t && t.image_url) { img.src = safeUrl(t.image_url); img.hidden = false; q("#plNoImg").hidden = true; }
  else { img.hidden = true; q("#plNoImg").hidden = false; }
  const playing = api.playing;
  q("#plPlay").innerHTML = icon(playing ? "pause" : "play");
  q("#plPlay").setAttribute("aria-label", playing ? "Jeda" : "Putar");
  q("#plShuffle").classList.toggle("on", P.shuffle);
  q("#plShuffle").setAttribute("aria-pressed", String(P.shuffle));
  const r = q("#plRepeat");
  r.classList.toggle("on", P.repeat !== "off");
  r.dataset.mode = P.repeat === "one" ? "1" : "";
  r.setAttribute("aria-label", "Ulangi: " + { off: "mati", all: "semua", one: "satu lagu" }[P.repeat]);
  q("#plMute").innerHTML = icon(audio.muted || P.vol === 0 ? "mute" : "volume");
  bar.classList.toggle("is-playing", playing);
  progress();
}

export { audio };
