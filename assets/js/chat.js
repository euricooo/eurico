import { supabase, isConfigured } from "./supabase.js";
import { $, esc, store, toast } from "./util.js";
import { icon } from "./icons.js";

/* Chat live publik: Supabase Realtime (postgres_changes) + polling cadangan.
   Presence dipakai untuk jumlah pengunjung yang sedang online. */
const MAX_SHOWN = 120;
const fmt = (d) => new Date(d).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

function clientId() {
  let id = store.get("ed_chat_client");
  if (!id || String(id).length < 8) {
    id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/-/g, "");
    store.set("ed_chat_client", id);
  }
  return id;
}

export function mountChat(root) {
  const cid = clientId();
  root.innerHTML = `
    <div class="chat">
      <div class="chat-head">
        <div><span class="section-index">LIVE CHAT / PUBLIK</span><b class="chat-title">Ruang diskusi</b></div>
        <span class="chat-online" id="chatOnline"><i></i><span id="chatOnlineN">—</span> online</span>
      </div>
      <div class="chat-log" id="chatLog" role="log" aria-live="polite" aria-label="Pesan chat"><p class="empty-state">Memuat percakapan...</p></div>
      <form class="chat-form" id="chatForm" autocomplete="off">
        <input name="nick" maxlength="40" required placeholder="Nama panggilan" aria-label="Nama panggilan">
        <input name="body" maxlength="500" required placeholder="Tulis pesan..." aria-label="Pesan">
        <button class="btn btn-primary btn-small" type="submit" id="chatSend">${icon("send")}<span>Kirim</span></button>
      </form>
      <p class="chat-note" id="chatNote">Chat ini bersifat publik: semua pengunjung bisa membaca pesan. Jangan bagikan data pribadi.</p>
    </div>`;
  const log = $("#chatLog", root);
  const form = $("#chatForm", root);
  const note = $("#chatNote", root);
  form.elements.nick.value = store.get("ed_chat_nick", "") || "";

  const seen = new Set();
  let channel = null, presence = null, poll = null, stop = false, live = false;

  function add(m, scroll = true) {
    if (!m || seen.has(m.id)) return;
    seen.add(m.id);
    const empty = log.querySelector(".empty-state");
    if (empty) empty.remove();
    const mine = m.client_id === cid && !m.is_admin;
    const el = document.createElement("div");
    el.className = "msg" + (mine ? " mine" : "") + (m.is_admin ? " admin" : "");
    el.dataset.id = m.id;
    el.innerHTML = `<div class="msg-top"><b>${esc(m.nickname)}</b>${m.is_admin ? '<em class="msg-badge">ADMIN</em>' : ""}<time>${fmt(m.created_at)}</time></div><p>${esc(m.body)}</p>`;
    const near = log.scrollHeight - log.scrollTop - log.clientHeight < 120;
    log.appendChild(el);
    while (log.children.length > MAX_SHOWN) log.firstElementChild.remove();
    if (scroll && (near || mine)) log.scrollTop = log.scrollHeight;
  }

  async function fetchRecent(first = false) {
    const { data, error } = await supabase.from("chat_messages").select("*").order("created_at", { ascending: false }).limit(80);
    if (error) {
      if (first) log.innerHTML = `<p class="empty-state">Chat belum aktif. Jalankan migrasi <code>002_pages_music_chat.sql</code> di Supabase.</p>`;
      return false;
    }
    const rows = (data || []).reverse();
    if (first) log.innerHTML = "";
    if (first && !rows.length) log.innerHTML = '<p class="empty-state">Belum ada pesan. Jadilah yang pertama menyapa!</p>';
    rows.forEach((m) => add(m, first));
    if (first) log.scrollTop = log.scrollHeight;
    return true;
  }

  if (!isConfigured) {
    log.innerHTML = '<p class="empty-state">Chat belum aktif karena Supabase belum dikonfigurasi.</p>';
    form.querySelectorAll("input,button").forEach((x) => (x.disabled = true));
    return () => {};
  }

  fetchRecent(true).then((ok) => {
    if (!ok || stop) return;
    channel = supabase
      .channel("chat-room")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (p) => add(p.new))
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages" }, (p) => {
        const id = p.old && p.old.id;
        const el = id && log.querySelector(`[data-id="${CSS.escape(id)}"]`);
        if (el) el.remove();
      })
      .subscribe((status) => {
        live = status === "SUBSCRIBED";
        note.dataset.live = live ? "1" : "";
      });
    // cadangan bila Realtime belum aktif / terputus
    poll = setInterval(() => { if (!live && !document.hidden) fetchRecent(false); }, 7000);
    presence = supabase.channel("site-presence", { config: { presence: { key: cid } } });
    presence
      .on("presence", { event: "sync" }, () => {
        const n = Object.keys(presence.presenceState()).length;
        const el = $("#chatOnlineN", root);
        if (el) el.textContent = String(Math.max(1, n));
      })
      .subscribe(async (s) => { if (s === "SUBSCRIBED") await presence.track({ at: Date.now() }); });
  });

  let busy = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const nick = form.elements.nick.value.trim().slice(0, 40);
    const body = form.elements.body.value.trim().slice(0, 500);
    if (!nick || !body) return;
    busy = true;
    $("#chatSend", root).disabled = true;
    store.set("ed_chat_nick", nick);
    const { data, error } = await supabase
      .from("chat_messages")
      .insert({ client_id: cid, nickname: nick, body })
      .select()
      .single();
    busy = false;
    $("#chatSend", root).disabled = false;
    if (error) {
      toast(/cepat|banyak/i.test(error.message) ? error.message : "Pesan belum terkirim. Coba lagi.");
      return;
    }
    form.elements.body.value = "";
    form.elements.body.focus();
    if (data) add(data);
  });

  return () => {
    stop = true;
    clearInterval(poll);
    if (channel) supabase.removeChannel(channel);
    if (presence) supabase.removeChannel(presence);
  };
}
