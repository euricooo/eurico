import { supabase, isConfigured } from "./supabase.js";
const $ = (s) => document.querySelector(s);
const esc = (v = "") =>
  String(v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const safeUrl = (v = "") => {
  try {
    const u = new URL(v, location.href);
    return ["http:", "https:"].includes(u.protocol) ? u.href : "#";
  } catch {
    return "#";
  }
};
const categories = [
  "profile",
  "experience",
  "education",
  "skills",
  "projects",
  "certifications",
  "cv",
  "gallery",
  "hobbies",
  "social",
];
const data = Object.fromEntries(categories.map((k) => [k, []]));
function setText(id, value) {
  const el = $(id);
  if (el && value) el.textContent = value;
}
function renderProfile(p) {
  if (!p) return;
  setText("#heroName", p.title || "Eurico Daru Lumintang.");
  setText(
    "#heroRole",
    p.subtitle || "IT Enthusiast · Network Technician · Informatics Student",
  );
  setText("#heroDesc", p.description);
  setText("#aboutText", p.description);
  setText("#heroLocation", p.location || "Jakarta, Indonesia");
  if (p.image_url) {
    $("#heroAvatar").innerHTML =
      `<img src="${safeUrl(p.image_url)}" alt="Foto profil">`;
  }
  if (p.file_url) {
    $("#heroCv").href = safeUrl(p.file_url);
    $("#heroCv").textContent = "Download CV ↗";
    $("#heroCv").target = "_blank";
  }
}
function timeline(items) {
  return (
    items
      .map(
        (x) =>
          `<article class="timeline-item"><span class="timeline-date">${esc(x.date_label || "")}</span><div><h4>${esc(x.title)}</h4><span class="org">${esc(x.subtitle || "")}</span>${x.description ? `<p>${esc(x.description)}</p>` : ""}${x.url ? `<p><a class="text-link" href="${safeUrl(x.url)}" target="_blank" rel="noopener">More information ↗</a></p>` : ""}</div></article>`,
      )
      .join("") || '<p class="empty-state">Belum ada konten.</p>'
  );
}
function render() {
  const profile = data.profile.find((x) => x.is_published);
  renderProfile(profile);
  $("#experienceList").innerHTML = timeline(
    data.experience.filter((x) => x.is_published),
  );
  $("#educationList").innerHTML = timeline(
    data.education.filter((x) => x.is_published),
  );
  $("#skillsList").innerHTML =
    data.skills
      .filter((x) => x.is_published)
      .map(
        (x) =>
          `<article class="skill-card"><span>${esc(x.date_label || "SKILL")}</span><h4>${esc(x.title)}</h4><p>${esc(x.description || x.subtitle || "")}</p></article>`,
      )
      .join("") || '<p class="empty-state">Belum ada konten.</p>';
  $("#projectsList").innerHTML =
    data.projects
      .filter((x) => x.is_published)
      .map(
        (x) =>
          `<article class="project-card"><div class="project-image">${x.image_url ? `<img src="${safeUrl(x.image_url)}" alt="${esc(x.title)}" loading="lazy">` : '<span class="project-placeholder">PROJECT / STUDY</span>'}</div><div class="project-info"><div class="project-meta"><span>${esc(x.subtitle || "PROJECT")}</span><span>${esc(x.date_label || "")}</span></div><h3>${esc(x.title)}</h3><p>${esc(x.description || "")}</p>${x.url ? `<a class="text-link" href="${safeUrl(x.url)}" target="_blank" rel="noopener">View project ↗</a>` : ""}</div></article>`,
      )
      .join("") || '<p class="empty-state">Belum ada proyek.</p>';
  $("#certificationsList").innerHTML =
    data.certifications
      .filter((x) => x.is_published)
      .map(
        (x) =>
          `<article class="certificate-item"><div class="cert-icon">✧</div><div><h3>${esc(x.title)}</h3><p>${esc(x.subtitle || "")}${x.description ? " · " + esc(x.description) : ""}</p>${x.file_url ? `<a class="text-link" href="${safeUrl(x.file_url)}" target="_blank" rel="noopener">View certificate ↗</a>` : ""}</div><span class="cert-date">${esc(x.date_label || "")}</span></article>`,
      )
      .join("") || '<p class="empty-state">Belum ada sertifikat.</p>';
  $("#galleryList").innerHTML =
    data.gallery
      .filter((x) => x.is_published)
      .map(
        (x) =>
          `<article class="gallery-card">${x.image_url ? `<img src="${safeUrl(x.image_url)}" alt="${esc(x.title)}" loading="lazy">` : x.file_url && /\.mp4($|\?)/i.test(x.file_url) ? `<video src="${safeUrl(x.file_url)}" controls></video>` : ""}<div class="gallery-caption">${esc(x.title)}</div></article>`,
      )
      .join("") || '<p class="empty-state">Belum ada foto atau video.</p>';
  $("#hobbiesList").innerHTML =
    data.hobbies
      .filter((x) => x.is_published)
      .map((x) => `<span class="hobby-tag">${esc(x.title)}</span>`)
      .join("") || '<span class="empty-state">Belum ada hobi.</span>';
  $("#socialLinks").innerHTML = data.social
    .filter((x) => x.is_published)
    .map(
      (x) =>
        `<a href="${safeUrl(x.url)}" target="_blank" rel="noopener">${esc(x.title)} ↗</a>`,
    )
    .join("");
  const cv = data.cv.find((x) => x.is_published);
  if (cv?.file_url) {
    $("#heroCv").href = safeUrl(cv.file_url);
    $("#heroCv").target = "_blank";
    $("#heroCv").textContent = "Download CV ↗";
  }
}
async function load() {
  if (!isConfigured) return;
  const { data: rows, error } = await supabase
    .from("portfolio_items")
    .select("*")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) {
    console.warn("Supabase:", error.message);
    return;
  }
  for (const row of rows || []) {
    if (data[row.category]) data[row.category].push(row);
  }
  render();
}
$("#menuToggle")?.addEventListener("click", () =>
  $("#mainNav").classList.toggle("open"),
);
$("#mainNav")
  ?.querySelectorAll("a")
  .forEach((a) =>
    a.addEventListener("click", () => $("#mainNav").classList.remove("open")),
  );
$("#year").textContent = new Date().getFullYear();
$("#contactForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const status = $("#contactStatus");
  if (!isConfigured) {
    status.textContent =
      "Form kontak belum aktif. Silakan hubungi melalui media sosial.";
    return;
  }
  const f = new FormData(e.currentTarget);
  status.textContent = "Mengirim pesan...";
  const { error } = await supabase
    .from("messages")
    .insert({
      name: f.get("name"),
      email: f.get("email"),
      message: f.get("message"),
    });
  if (error) {
    status.textContent = "Pesan belum terkirim. Coba lagi nanti.";
    console.error(error);
  } else {
    status.textContent = "Pesan berhasil dikirim. Terima kasih!";
    e.currentTarget.reset();
  }
});
load();
