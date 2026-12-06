import { supabase, isConfigured } from "./supabase.js";
import { ICON_KEYS, iconHTML, FALLBACK } from "./icons.js";
const $ = (s) => document.querySelector(s);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const CATS_FOR_SELECT = ["experience","education","skills","tools","projects","visual_projects","certifications","gallery","hobbies","social","music","profile","cv"];
const labels = {
  profile: "Profile",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  tools: "Tools",
  projects: "Project Teknologi",
  visual_projects: "Project Visual",
  certifications: "Sertifikat",
  music: "Music",
  chat: "Live Chat",
  cv: "CV & Resume",
  gallery: "Gallery",
  hobbies: "Hobi",
  social: "Contact / Social",
  messages: "Messages",
};
const descriptions = {
  profile:
    "Informasi utama yang tampil di bagian pembuka website. Gunakan satu item profile.",
  experience: "Riwayat pekerjaan, magang, dan pengalaman profesional.",
  education: "Riwayat pendidikan formal dan nonformal.",
  skills: "Kemampuan teknis, tools, dan bidang yang sedang dipelajari.",
  tools: "Software, hardware, dan perangkat yang dipakai. Tampil di halaman Tools.",
  projects: "Proyek teknologi: sistem, jaringan, pengembangan, tugas kuliah.",
  visual_projects: "Karya visual dan desain. Tampil di halaman Project Visual.",
  music: "Lagu untuk pemutar musik. TITLE = judul, SUBTITLE = artis, foto = cover, file audio = upload atau URL audio.",
  certifications: "Sertifikat pelatihan, kursus, dan pencapaian.",
  cv: "Dokumen CV atau resume yang dapat diunduh pengunjung.",
  gallery: "Foto, dokumentasi, dan karya visual.",
  hobbies: "Minat dan aktivitas di luar pekerjaan.",
  social: "Tautan LinkedIn, GitHub, Instagram, dan kontak publik.",
};
let current = "overview",
  items = [];
function status(el, msg, error = false) {
  el.textContent = msg;
  el.style.color = error ? "#efa0a0" : "#83dfc1";
}
function showConfig() {
  $("#configNotice").hidden = false;
  $("#loginPanel").hidden = true;
  $("#adminContent").hidden = true;
}
function setActive(cat) {
  current = cat;
  document
    .querySelectorAll(".admin-nav-item")
    .forEach((b) => b.classList.toggle("active", b.dataset.category === cat));
  $("#pageTitle").textContent = labels[cat] || "Overview";
  $("#overviewPanel").hidden = cat !== "overview";
  $("#collectionPanel").hidden = !labels[cat] || cat === "messages" || cat === "chat";
  $("#messagesPanel").hidden = cat !== "messages";
  $("#chatPanel").hidden = cat !== "chat";
  stopChatRealtime();
  $("#editorPanel").hidden = true;
  if (cat !== "overview") loadItems(cat);
  if (cat === "messages") loadMessages();
  if (cat === "chat") { loadChat(); startChatRealtime(); }
}
async function checkAdmin() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    $("#loginPanel").hidden = false;
    $("#adminContent").hidden = true;
    return;
  }
  const { data: admin, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (error || !admin) {
    await supabase.auth.signOut();
    $("#loginPanel").hidden = false;
    $("#adminContent").hidden = true;
    status($("#loginStatus"), "Akun ini belum diberi akses admin.", true);
    return;
  }
  $("#adminEmail").textContent = session.user.email || "Admin";
  $("#loginPanel").hidden = true;
  $("#adminContent").hidden = false;
  setActive(current);
  loadStats();
}
async function loadStats() {
  const cats = ["projects", "visual_projects", "certifications", "music"];
  const results = await Promise.all(
    cats.map((c) =>
      supabase
        .from("portfolio_items")
        .select("id", { count: "exact", head: true })
        .eq("category", c),
    ),
  );
  $("#statGrid").innerHTML = cats
    .map(
      (c, i) =>
        `<div class="stat-card"><span>${labels[c].toUpperCase()}</span><strong>${results[i].count ?? "—"}</strong></div>`,
    )
    .join("");
}
async function loadItems(cat) {
  current = cat;
  $("#collectionDescription").textContent =
    descriptions[cat] || "Kelola konten website.";
  $("#addItemBtn").hidden = false;
  const { data, error } = await supabase
    .from("portfolio_items")
    .select("*")
    .eq("category", cat)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) {
    $("#itemsList").innerHTML =
      `<p class="empty-state">Gagal memuat data: ${esc(error.message)}</p>`;
    return;
  }
  items = data || [];
  renderItems();
}
function renderItems() {
  if (!items.length) {
    $("#itemsList").innerHTML =
      '<p class="empty-state">Belum ada data. Klik Add new untuk menambahkan.</p>';
    return;
  }
  $("#itemsList").innerHTML = items
    .map(
      (x) =>
        `<article class="item-row"><div class="item-thumb">${x.image_url ? `<img src="${esc(x.image_url)}" alt="">` : "✧"}</div><div class="item-row-main"><b><span class="item-ic">${iconHTML(x.icon, FALLBACK[x.category] || "star")}</span>${esc(x.title)}</b><small>${esc(x.subtitle || x.date_label || "")}${x.is_published ? " · Published" : " · Draft"}</small>${x.category === "music" && x.file_url ? `<audio controls preload="none" src="${esc(x.file_url)}"></audio>` : ""}</div><div class="item-row-actions"><button class="row-action" data-edit="${x.id}">Edit</button><button class="row-action" data-delete="${x.id}">Delete</button></div></article>`,
    )
    .join("");
  $("#itemsList")
    .querySelectorAll("[data-edit]")
    .forEach((b) =>
      b.addEventListener("click", () => editItem(b.dataset.edit)),
    );
  $("#itemsList")
    .querySelectorAll("[data-delete]")
    .forEach((b) =>
      b.addEventListener("click", () => deleteItem(b.dataset.delete)),
    );
}
function openEditor(item = null) {
  $("#editorPanel").hidden = false;
  $("#editorTitle").textContent = item
    ? "Edit item"
    : "Add new " + (labels[current] || "item");
  $("#itemForm").reset();
  $("#itemForm").elements.id.value = item?.id || "";
  const sel = $("#categorySelect");
  sel.innerHTML = CATS_FOR_SELECT.map((c) => `<option value="${c}">${esc(labels[c] || c)}</option>`).join("");
  sel.value = item?.category || (CATS_FOR_SELECT.includes(current) ? current : "experience");
  for (const key of [
    "title",
    "subtitle",
    "date_label",
    "description",
    "url",
    "image_url",
    "file_url",
    "location",
    "icon",
    "sort_order",
  ])
    $("#itemForm").elements[key].value =
      item?.[key] ?? (key === "sort_order" ? 0 : "");
  $("#itemForm").elements.is_published.checked = item?.is_published ?? true;
  $("#fileUpload").value = "";
  $("#imageUpload").value = "";
  $("#uploadStatus").textContent = "";
  $("#imageUploadStatus").textContent = "";
  updatePreview();
  $("#itemStatus").textContent = "";
  $("#editorPanel").scrollIntoView({ behavior: "smooth", block: "start" });
}
function editItem(id) {
  const item = items.find((x) => x.id === id);
  if (item) openEditor(item);
}
async function deleteItem(id) {
  const item = items.find((x) => x.id === id);
  if (!item || !confirm(`Hapus "${item.title}"?`)) return;
  const { error } = await supabase
    .from("portfolio_items")
    .delete()
    .eq("id", id);
  if (error) {
    alert("Gagal menghapus: " + error.message);
    return;
  }
  await loadItems(current);
  loadStats();
}
$("#itemForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const btn = $("#saveItemBtn");
  btn.disabled = true;
  status($("#itemStatus"), "Menyimpan...");
  let fileUrl = form.elements.file_url.value.trim(),
    imageUrl = form.elements.image_url.value.trim();
  const cat = form.elements.category.value;
  const upload = async (file, limitMb, statusEl) => {
    if (file.size > limitMb * 1024 * 1024) throw new Error(`Ukuran file melebihi ${limitMb} MB.`);
    const ext = file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${cat}/${crypto.randomUUID()}.${ext}`;
    status(statusEl, "Mengunggah file...");
    const { error: upErr } = await supabase.storage.from("portfolio-files").upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
    if (upErr) throw upErr;
    status(statusEl, "Terunggah.");
    return supabase.storage.from("portfolio-files").getPublicUrl(path).data.publicUrl;
  };
  try {
    const img = $("#imageUpload").files[0];
    if (img) imageUrl = await upload(img, 10, $("#imageUploadStatus"));
    const file = $("#fileUpload").files[0];
    if (file) {
      const url = await upload(file, file.type.startsWith("audio/") ? 20 : 10, $("#uploadStatus"));
      if (file.type.startsWith("image/")) imageUrl = url; else fileUrl = url;
    }
    const payload = {
      category: cat,
      title: form.elements.title.value.trim(),
      subtitle: form.elements.subtitle.value.trim(),
      date_label: form.elements.date_label.value.trim(),
      description: form.elements.description.value.trim(),
      url: form.elements.url.value.trim() || null,
      image_url: imageUrl || null,
      file_url: fileUrl || null,
      location: form.elements.location.value.trim() || null,
      icon: form.elements.icon.value.trim() || null,
      sort_order: Number(form.elements.sort_order.value) || 0,
      is_published: form.elements.is_published.checked,
    };
    const id = form.elements.id.value;
    const result = id
      ? await supabase.from("portfolio_items").update(payload).eq("id", id)
      : await supabase.from("portfolio_items").insert(payload);
    if (result.error) throw result.error;
    status($("#itemStatus"), "Berhasil disimpan.");
    $("#editorPanel").hidden = true;
    if (cat !== current && labels[cat]) setActive(cat);
    else await loadItems(current);
    loadStats();
  } catch (err) {
    status($("#itemStatus"), err.message || "Terjadi kesalahan.", true);
  } finally {
    btn.disabled = false;
  }
});
async function loadMessages() {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    $("#messagesList").innerHTML =
      `<p class="empty-state">${esc(error.message)}</p>`;
    return;
  }
  $("#messagesList").innerHTML =
    (data || [])
      .map(
        (m) =>
          `<article class="message-row"><b>${esc(m.name)}</b><small>${esc(m.email)} · ${new Date(m.created_at).toLocaleString("id-ID")}</small><p>${esc(m.message)}</p><button data-message-delete="${m.id}">Delete message</button></article>`,
      )
      .join("") || '<p class="empty-state">Belum ada pesan.</p>';
  $("#messagesList")
    .querySelectorAll("[data-message-delete]")
    .forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Hapus pesan ini?")) return;
        const { error } = await supabase
          .from("messages")
          .delete()
          .eq("id", b.dataset.messageDelete);
        if (error) alert(error.message);
        else loadMessages();
      }),
    );
}
function updatePreview() {
  const f = $("#itemForm").elements;
  const imgFile = $("#imageUpload").files[0];
  const src = imgFile ? URL.createObjectURL(imgFile) : f.image_url.value.trim();
  const box = $("#previewImg");
  box.innerHTML = /^(https?:|blob:)/i.test(src) ? `<img src="${esc(src)}" alt="Preview">` : "Belum ada foto";
  $("#previewIcon").innerHTML = iconHTML(f.icon.value, FALLBACK[f.category.value] || "star");
  const a = $("#previewAudio");
  const audioFile = $("#fileUpload").files[0];
  const aSrc = audioFile && audioFile.type.startsWith("audio/") ? URL.createObjectURL(audioFile) : f.file_url.value.trim();
  const isAudio = f.category.value === "music" && /^(https?:|blob:)/i.test(aSrc);
  a.hidden = !isAudio;
  if (isAudio && a.dataset.src !== aSrc) { a.src = aSrc; a.dataset.src = aSrc; }
}
$("#iconKeys").innerHTML = ICON_KEYS.map((k) => `<option value="${k}">`).join("");
["input", "change"].forEach((ev) => $("#itemForm").addEventListener(ev, updatePreview));

/* ---------- Live chat (admin) ---------- */
let chatChannel = null;
async function loadChat() {
  const { data, error } = await supabase.from("chat_messages").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) { $("#chatList").innerHTML = `<p class="empty-state">${esc(error.message)} — jalankan migrasi 002 di Supabase.</p>`; return; }
  $("#chatList").innerHTML = (data || []).map((m) => `<article class="message-row"><b>${esc(m.nickname)}${m.is_admin ? " · ADMIN" : ""}</b><small>${new Date(m.created_at).toLocaleString("id-ID")}</small><p>${esc(m.body)}</p><button data-chat-delete="${m.id}">Delete</button></article>`).join("") || '<p class="empty-state">Belum ada pesan chat.</p>';
}
function startChatRealtime() {
  stopChatRealtime();
  chatChannel = supabase.channel("admin-chat").on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, loadChat).subscribe();
}
function stopChatRealtime() {
  if (chatChannel) { supabase.removeChannel(chatChannel); chatChannel = null; }
}
$("#chatList").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-chat-delete]");
  if (!b || !confirm("Hapus pesan chat ini?")) return;
  const { error } = await supabase.from("chat_messages").delete().eq("id", b.dataset.chatDelete);
  if (error) alert(error.message); else loadChat();
});
$("#refreshChatBtn").addEventListener("click", loadChat);
$("#chatReplyForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const body = e.currentTarget.elements.body.value.trim();
  if (!body) return;
  const { error } = await supabase.from("chat_messages").insert({ client_id: "admin-" + (crypto.randomUUID ? crypto.randomUUID().slice(0, 12) : "console"), nickname: "Eurico (Admin)", body, is_admin: true });
  if (error) { status($("#chatReplyStatus"), error.message, true); return; }
  e.currentTarget.reset();
  status($("#chatReplyStatus"), "Terkirim.");
  loadChat();
});

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.currentTarget);
  status($("#loginStatus"), "Signing in...");
  const { error } = await supabase.auth.signInWithPassword({
    email: f.get("email"),
    password: f.get("password"),
  });
  if (error) {
    status($("#loginStatus"), error.message, true);
    return;
  }
  await checkAdmin();
});
$("#logoutBtn").addEventListener("click", async () => {
  await supabase.auth.signOut();
  location.reload();
});
$("#adminNav").addEventListener("click", (e) => {
  const b = e.target.closest("[data-category]");
  if (b) setActive(b.dataset.category);
});
$("#addItemBtn").addEventListener("click", () => openEditor());
$("#cancelEditBtn").addEventListener(
  "click",
  () => ($("#editorPanel").hidden = true),
);
$("#cancelEditBtn2").addEventListener(
  "click",
  () => ($("#editorPanel").hidden = true),
);
$("#refreshMessagesBtn").addEventListener("click", loadMessages);
document
  .querySelectorAll("[data-jump]")
  .forEach((b) => b.addEventListener("click", () => setActive(b.dataset.jump)));
if (!isConfigured) showConfig();
else checkAdmin();
