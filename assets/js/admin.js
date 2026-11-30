
import { supabase, isConfigured } from "./supabase.js";

const $ = (s) => document.querySelector(s);

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[c],
  );

const labels = {
  profile: "Profile",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  tech_stack: "Tech Stack",
  editing_apps: "Editing Applications",
  projects: "Projects",
  certifications: "Certifications",
  cv: "CV & Resume",
  gallery: "Gallery",
  hobbies: "Hobbies",
  current_status: "Current Status",
  currently_listening: "Currently Listening",
  social: "Social Links",
  messages: "Messages",
};

const descriptions = {
  profile: "Informasi utama yang tampil di bagian pembuka website. Gunakan satu item profile.",
  experience: "Riwayat pekerjaan, magang, dan pengalaman profesional.",
  education: "Riwayat pendidikan formal dan nonformal.",
  skills: "Kemampuan teknis dan bidang yang sedang dipelajari.",
  tech_stack: "Teknologi, bahasa pemrograman, platform, database, dan tools yang kamu gunakan.",
  editing_apps: "Aplikasi untuk editing foto, video, desain, dan kebutuhan kreatif lainnya.",
  projects: "Proyek pribadi, tugas kuliah, dan dokumentasi pekerjaan.",
  certifications: "Sertifikat pelatihan, kursus, dan pencapaian.",
  cv: "Dokumen CV atau resume yang dapat diunduh pengunjung.",
  gallery: "Foto, dokumentasi, dan karya visual.",
  hobbies: "Minat dan aktivitas di luar pekerjaan.",
  current_status: "Status atau aktivitas yang sedang kamu jalani saat ini. Gunakan satu item aktif.",
  currently_listening: "Musik yang sedang kamu dengarkan. Gunakan satu item aktif.",
  social: "Tautan LinkedIn, GitHub, Instagram, dan kontak publik.",
};

let current = "overview";
let items = [];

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

  document.querySelectorAll(".admin-nav-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.category === cat);
  });

  $("#pageTitle").textContent = labels[cat] || "Overview";
  $("#overviewPanel").hidden = cat !== "overview";
  $("#collectionPanel").hidden = !labels[cat] || cat === "messages";
  $("#messagesPanel").hidden = cat !== "messages";
  $("#editorPanel").hidden = true;

  if (labels[cat] && cat !== "messages") loadItems(cat);
  if (cat === "messages") loadMessages();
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
  const cats = [
    "projects",
    "certifications",
    "experience",
    "tech_stack",
    "editing_apps",
    "gallery",
  ];

  const results = await Promise.all(
    cats.map((cat) =>
      supabase
        .from("portfolio_items")
        .select("id", { count: "exact", head: true })
        .eq("category", cat),
    ),
  );

  const icons = {
    projects: "◫",
    certifications: "✧",
    experience: "▤",
    tech_stack: "⌘",
    editing_apps: "▧",
    gallery: "▦",
  };

  $("#statGrid").innerHTML = cats
    .map(
      (cat, i) => `
        <div class="stat-card">
          <span>${icons[cat]} ${labels[cat].toUpperCase()}</span>
          <strong>${results[i].error ? "—" : results[i].count ?? 0}</strong>
        </div>
      `,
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
      (x) => `
        <article class="item-row">
          <div class="item-thumb">
            ${
              x.image_url
                ? `<img src="${esc(x.image_url)}" alt="" loading="lazy">`
                : "✧"
            }
          </div>
          <div class="item-row-main">
            <b>${esc(x.title)}</b>
            <small>
              ${esc(x.subtitle || x.date_label || "")}
              ${x.is_published ? " · Published" : " · Draft"}
            </small>
          </div>
          <div class="item-row-actions">
            <button class="row-action" data-edit="${esc(x.id)}">Edit</button>
            <button class="row-action" data-delete="${esc(x.id)}">Delete</button>
          </div>
        </article>
      `,
    )
    .join("");

  $("#itemsList")
    .querySelectorAll("[data-edit]")
    .forEach((button) => {
      button.addEventListener("click", () => editItem(button.dataset.edit));
    });

  $("#itemsList")
    .querySelectorAll("[data-delete]")
    .forEach((button) => {
      button.addEventListener("click", () => deleteItem(button.dataset.delete));
    });
}

function openEditor(item = null) {
  $("#editorPanel").hidden = false;
  $("#editorTitle").textContent = item
    ? "Edit item"
    : "Add new " + (labels[current] || "item");

  $("#itemForm").reset();
  $("#itemForm").elements.id.value = item?.id || "";

  for (const key of [
    "title",
    "subtitle",
    "date_label",
    "description",
    "url",
    "image_url",
    "file_url",
    "location",
    "sort_order",
  ]) {
    $("#itemForm").elements[key].value =
      item?.[key] ?? (key === "sort_order" ? 0 : "");
  }

  $("#itemForm").elements.is_published.checked =
    item?.is_published ?? true;

  $("#fileUpload").value = "";
  $("#uploadStatus").textContent = "";
  $("#itemStatus").textContent = "";

  $("#editorPanel").scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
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

  let fileUrl = form.elements.file_url.value.trim();
  let imageUrl = form.elements.image_url.value.trim();

  const file = $("#fileUpload").files[0];

  try {
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error("Ukuran file melebihi 10 MB.");
      }

      const ext = file.name
        .split(".")
        .pop()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

      const path = `${current}/${crypto.randomUUID()}.${ext}`;

      status($("#uploadStatus"), "Mengunggah file...");

      const { error: upErr } = await supabase.storage
        .from("portfolio-files")
        .upload(path, file, {
          upsert: false,
          contentType: file.type || "application/octet-stream",
        });

      if (upErr) throw upErr;

      const { data: urlData } = supabase.storage
        .from("portfolio-files")
        .getPublicUrl(path);

      if (file.type.startsWith("image/")) {
        imageUrl = urlData.publicUrl;
      } else {
        fileUrl = urlData.publicUrl;
      }
    }

    const payload = {
      category: current,
      title: form.elements.title.value.trim(),
      subtitle: form.elements.subtitle.value.trim(),
      date_label: form.elements.date_label.value.trim(),
      description: form.elements.description.value.trim(),
      url: form.elements.url.value.trim() || null,
      image_url: imageUrl || null,
      file_url: fileUrl || null,
      location: form.elements.location.value.trim() || null,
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

    await loadItems(current);
    loadStats();
  } catch (err) {
    status(
      $("#itemStatus"),
      err.message || "Terjadi kesalahan.",
      true,
    );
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
        (m) => `
          <article class="message-row">
            <b>${esc(m.name)}</b>
            <small>
              ${esc(m.email)} ·
              ${new Date(m.created_at).toLocaleString("id-ID")}
            </small>
            <p>${esc(m.message)}</p>
            <button data-message-delete="${esc(m.id)}">Delete message</button>
          </article>
        `,
      )
      .join("") || '<p class="empty-state">Belum ada pesan.</p>';

  $("#messagesList")
    .querySelectorAll("[data-message-delete]")
    .forEach((button) => {
      button.addEventListener("click", async () => {
        if (!confirm("Hapus pesan ini?")) return;

        const { error } = await supabase
          .from("messages")
          .delete()
          .eq("id", button.dataset.messageDelete);

        if (error) alert(error.message);
        else loadMessages();
      });
    });
}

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
  const button = e.target.closest("[data-category]");
  if (button) setActive(button.dataset.category);
});

$("#addItemBtn").addEventListener("click", () => openEditor());

$("#cancelEditBtn").addEventListener("click", () => {
  $("#editorPanel").hidden = true;
});

$("#cancelEditBtn2").addEventListener("click", () => {
  $("#editorPanel").hidden = true;
});

$("#refreshMessagesBtn").addEventListener("click", loadMessages);

document.querySelectorAll("[data-jump]").forEach((button) => {
  button.addEventListener("click", () => setActive(button.dataset.jump));
});

if (!isConfigured) {
  showConfig();
} else {
  checkAdmin();
}
