
import { supabase, isConfigured } from "./supabase.js";

const $ = (s) => document.querySelector(s);

const esc = (v = "") =>
  String(v).replace(/[&<>"']/g, (c) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[c],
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
  "tech_stack",
  "editing_apps",
  "projects",
  "certifications",
  "cv",
  "gallery",
  "hobbies",
  "current_status",
  "currently_listening",
  "social",
];

const data = Object.fromEntries(categories.map((k) => [k, []]));

function setText(id, value) {
  const el = $(id);
  if (el && value) el.textContent = value;
}

/* ==========================================
   DYNAMIC SECTIONS
========================================== */

function createSection(id, title, index, description, position) {
  if (document.getElementById(id)) return;

  const section = document.createElement("section");
  section.id = id;
  section.className = "content-section section-wrap";

  section.innerHTML = `
    <div class="section-heading">
      <div>
        <span class="section-index">${esc(index)}</span>
        <h2>${title}</h2>
      </div>
      <p class="section-note">${description}</p>
    </div>
    <div id="${id}Content"></div>
  `;

  position.insertAdjacentElement("afterend", section);
}

function setupDynamicSections() {
  const about = $("#about");
  const skills = $("#skills");
  const gallery = $("#gallery");

  if (about) {
    createSection(
      "statistics",
      'Personal <span>statistics.</span>',
      "02 / OVERVIEW",
      "A small overview of my journey so far.",
      about,
    );

    const stats = document.getElementById("statistics");
    if (stats) {
      stats.querySelector("#statisticsContent").className = "stat-grid";
    }

    createSection(
      "currentStatus",
      'Current <span>status.</span>',
      "03 / RIGHT NOW",
      "What I am currently working on and learning.",
      stats || about,
    );
  }

  if (skills) {
    createSection(
      "techStack",
      'Tech <span>stack.</span>',
      "04 / TECHNOLOGY",
      "Technologies, platforms, and tools I use or explore.",
      skills,
    );

    const tech = document.getElementById("techStack");
    if (tech) {
      tech.querySelector("#techStackContent").className = "skills-grid";
    }

    createSection(
      "editingApplications",
      'Editing <span>applications.</span>',
      "05 / CREATIVE TOOLS",
      "Applications for photo, video, and visual creation.",
      tech || skills,
    );

    const editing = document.getElementById("editingApplications");
    if (editing) {
      editing.querySelector("#editingApplicationsContent").className =
        "skills-grid";
    }
  }

  if (gallery) {
    createSection(
      "currentlyListening",
      'Currently <span>listening.</span>',
      "08 / NOW PLAYING",
      "A track currently on my playlist.",
      gallery,
    );
  }
}

/* ==========================================
   PROFILE
========================================== */

function renderProfile(p) {
  if (!p) return;

  setText("#heroName", p.title || "Eurico Daru Lumintang.");
  setText(
    "#heroRole",
    p.subtitle ||
      "IT Enthusiast · Network Technician · Informatics Student",
  );

  setText("#heroDesc", p.description);
  setText("#aboutText", p.description);
  setText("#heroLocation", p.location || "Jakarta, Indonesia");

  if (p.image_url && $("#heroAvatar")) {
    $("#heroAvatar").innerHTML = `
      <img
        src="${safeUrl(p.image_url)}"
        alt="Foto profil"
        loading="eager"
      >
    `;
  }

  if (p.file_url && $("#heroCv")) {
    $("#heroCv").href = safeUrl(p.file_url);
    $("#heroCv").textContent = "Download CV ↗";
    $("#heroCv").target = "_blank";
    $("#heroCv").rel = "noopener";
  }
}

/* ==========================================
   TIMELINE
========================================== */

function timeline(items) {
  return (
    items
      .map(
        (x) => `
          <article class="timeline-item">
            <span class="timeline-date">${esc(x.date_label || "")}</span>
            <div>
              <h4>${esc(x.title)}</h4>
              <span class="org">${esc(x.subtitle || "")}</span>
              ${
                x.description
                  ? `<p>${esc(x.description)}</p>`
                  : ""
              }
              ${
                x.url
                  ? `<p><a class="text-link" href="${safeUrl(x.url)}" target="_blank" rel="noopener">More information ↗</a></p>`
                  : ""
              }
            </div>
          </article>
        `,
      )
      .join("") || '<p class="empty-state">Belum ada konten.</p>'
  );
}

/* ==========================================
   PERSONAL STATISTICS
========================================== */

function renderStatistics() {
  const target = $("#statisticsContent");
  if (!target) return;

  const stats = [
    {
      label: "PROJECTS",
      value: data.projects.length,
    },
    {
      label: "CERTIFICATIONS",
      value: data.certifications.length,
    },
    {
      label: "EXPERIENCE",
      value: data.experience.length,
    },
    {
      label: "TECHNOLOGIES",
      value: data.tech_stack.length,
    },
  ];

  target.innerHTML = stats
    .map(
      (item) => `
        <div class="stat-card">
          <span>${esc(item.label)}</span>
          <strong>${item.value}</strong>
        </div>
      `,
    )
    .join("");
}

/* ==========================================
   CURRENT STATUS
========================================== */

function renderCurrentStatus() {
  const target = $("#currentStatusContent");
  if (!target) return;

  const item = data.current_status[0];

  if (!item) {
    target.innerHTML =
      '<p class="empty-state">Current status belum diatur.</p>';
    return;
  }

  target.innerHTML = `
    <article class="skill-card">
      <span>${esc(item.subtitle || "CURRENTLY")}</span>
      <h3>${esc(item.title)}</h3>
      ${
        item.description
          ? `<p>${esc(item.description)}</p>`
          : ""
      }
      ${
        item.url
          ? `<a class="text-link" href="${safeUrl(item.url)}" target="_blank" rel="noopener">More information ↗</a>`
          : ""
      }
    </article>
  `;
}

/* ==========================================
   SKILLS
========================================== */

function renderSkills() {
  const target = $("#skillsList");
  if (!target) return;

  target.innerHTML =
    data.skills
      .map(
        (x) => `
          <article class="skill-card">
            <span>${esc(x.date_label || "SKILL")}</span>
            <h4>${esc(x.title)}</h4>
            <p>${esc(x.description || x.subtitle || "")}</p>
          </article>
        `,
      )
      .join("") || '<p class="empty-state">Belum ada konten.</p>';
}

/* ==========================================
   TECH STACK
========================================== */

function renderTechStack() {
  const target = $("#techStackContent");
  if (!target) return;

  target.innerHTML =
    data.tech_stack
      .map(
        (x) => `
          <article class="skill-card">
            ${
              x.image_url
                ? `<img src="${safeUrl(x.image_url)}" alt="${esc(x.title)}" loading="lazy" decoding="async" style="width:36px;height:36px;object-fit:contain;margin-bottom:14px;">`
                : ""
            }
            <span>${esc(x.subtitle || "TECHNOLOGY")}</span>
            <h4>${esc(x.title)}</h4>
            ${
              x.description
                ? `<p>${esc(x.description)}</p>`
                : ""
            }
            ${
              x.url
                ? `<a class="text-link" href="${safeUrl(x.url)}" target="_blank" rel="noopener">Explore ↗</a>`
                : ""
            }
          </article>
        `,
      )
      .join("") ||
    '<p class="empty-state">Tech Stack belum ditambahkan.</p>';
}

/* ==========================================
   EDITING APPLICATIONS
========================================== */

function renderEditingApps() {
  const target = $("#editingApplicationsContent");
  if (!target) return;

  target.innerHTML =
    data.editing_apps
      .map(
        (x) => `
          <article class="skill-card">
            ${
              x.image_url
                ? `<img src="${safeUrl(x.image_url)}" alt="${esc(x.title)}" loading="lazy" decoding="async" style="width:42px;height:42px;object-fit:contain;margin-bottom:14px;">`
                : ""
            }
            <span>${esc(x.subtitle || "CREATIVE APPLICATION")}</span>
            <h4>${esc(x.title)}</h4>
            ${
              x.description
                ? `<p>${esc(x.description)}</p>`
                : ""
            }
            ${
              x.url
                ? `<a class="text-link" href="${safeUrl(x.url)}" target="_blank" rel="noopener">Visit website ↗</a>`
                : ""
            }
          </article>
        `,
      )
      .join("") ||
    '<p class="empty-state">Editing Applications belum ditambahkan.</p>';
}

/* ==========================================
   PROJECTS
========================================== */

function renderProjects() {
  const target = $("#projectsList");
  if (!target) return;

  target.innerHTML =
    data.projects
      .map(
        (x) => `
          <article class="project-card">
            <div class="project-image">
              ${
                x.image_url
                  ? `<img src="${safeUrl(x.image_url)}" alt="${esc(x.title)}" loading="lazy" decoding="async">`
                  : '<span class="project-placeholder">PROJECT / STUDY</span>'
              }
            </div>
            <div class="project-info">
              <div class="project-meta">
                <span>${esc(x.subtitle || "PROJECT")}</span>
                <span>${esc(x.date_label || "")}</span>
              </div>
              <h3>${esc(x.title)}</h3>
              <p>${esc(x.description || "")}</p>
              ${
                x.url
                  ? `<a class="text-link" href="${safeUrl(x.url)}" target="_blank" rel="noopener">View project ↗</a>`
                  : ""
              }
            </div>
          </article>
        `,
      )
      .join("") || '<p class="empty-state">Belum ada proyek.</p>';
}

/* ==========================================
   CERTIFICATIONS
========================================== */

function renderCertifications() {
  const target = $("#certificationsList");
  if (!target) return;

  target.innerHTML =
    data.certifications
      .map(
        (x) => `
          <article class="certificate-item">
            <div class="cert-icon">✧</div>
            <div>
              <h3>${esc(x.title)}</h3>
              <p>
                ${esc(x.subtitle || "")}
                ${x.description ? " · " + esc(x.description) : ""}
              </p>
              ${
                x.file_url
                  ? `<a class="text-link" href="${safeUrl(x.file_url)}" target="_blank" rel="noopener">View certificate ↗</a>`
                  : ""
              }
            </div>
            <span class="cert-date">${esc(x.date_label || "")}</span>
          </article>
        `,
      )
      .join("") || '<p class="empty-state">Belum ada sertifikat.</p>';
}

/* ==========================================
   GALLERY
========================================== */

function renderGallery() {
  const target = $("#galleryList");
  if (!target) return;

  target.innerHTML =
    data.gallery
      .map(
        (x) => `
          <article class="gallery-card">
            ${
              x.image_url
                ? `<img src="${safeUrl(x.image_url)}" alt="${esc(x.title)}" loading="lazy" decoding="async">`
                : x.file_url && /\.(mp4|webm)(\?|$)/i.test(x.file_url)
                  ? `<video src="${safeUrl(x.file_url)}" controls preload="metadata"></video>`
                  : ""
            }
            <div class="gallery-caption">${esc(x.title)}</div>
          </article>
        `,
      )
      .join("") || '<p class="empty-state">Belum ada foto atau video.</p>';
}

/* ==========================================
   HOBBIES
========================================== */

function renderHobbies() {
  const target = $("#hobbiesList");
  if (!target) return;

  target.innerHTML =
    data.hobbies
      .map((x) => `<span class="hobby-tag">${esc(x.title)}</span>`)
      .join("") || '<span class="empty-state">Belum ada hobi.</span>';
}

/* ==========================================
   CURRENTLY LISTENING
========================================== */

function renderCurrentlyListening() {
  const target = $("#currentlyListeningContent");
  if (!target) return;

  const item = data.currently_listening[0];

  if (!item) {
    target.innerHTML =
      '<p class="empty-state">Belum ada lagu yang ditampilkan.</p>';
    return;
  }

  target.innerHTML = `
    <article class="skill-card" style="display:flex;align-items:center;gap:20px;">
      ${
        item.image_url
          ? `<img src="${safeUrl(item.image_url)}" alt="${esc(item.title)}" loading="lazy" decoding="async" style="width:90px;height:90px;object-fit:cover;border-radius:12px;">`
          : ""
      }
      <div>
        <span>NOW PLAYING</span>
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.subtitle || "Unknown artist")}</p>
        ${
          item.url
            ? `<a class="text-link" href="${safeUrl(item.url)}" target="_blank" rel="noopener">Listen ↗</a>`
            : ""
        }
      </div>
    </article>
  `;
}

/* ==========================================
   SOCIAL LINKS AND CV
========================================== */

function renderSocialAndCv() {
  const social = $("#socialLinks");

  if (social) {
    social.innerHTML = data.social
      .map(
        (x) => `
          <a href="${safeUrl(x.url)}" target="_blank" rel="noopener">
            ${esc(x.title)} ↗
          </a>
        `,
      )
      .join("");
  }

  const cv = data.cv[0];

  if (cv?.file_url && $("#heroCv")) {
    $("#heroCv").href = safeUrl(cv.file_url);
    $("#heroCv").target = "_blank";
    $("#heroCv").rel = "noopener";
    $("#heroCv").textContent = "Download CV ↗";
  }
}

/* ==========================================
   RENDER ALL
========================================== */

function render() {
  const profile = data.profile[0];

  renderProfile(profile);
  renderStatistics();
  renderCurrentStatus();
  renderSkills();
  renderTechStack();
  renderEditingApps();
  renderProjects();
  renderCertifications();
  renderGallery();
  renderHobbies();
  renderCurrentlyListening();
  renderSocialAndCv();

  const experience = $("#experienceList");
  const education = $("#educationList");

  if (experience) {
    experience.innerHTML = timeline(data.experience);
  }

  if (education) {
    education.innerHTML = timeline(data.education);
  }
}

/* ==========================================
   LOAD SUPABASE DATA
========================================== */

async function load() {
  setupDynamicSections();

  if (!isConfigured) {
    console.warn("Supabase belum dikonfigurasi.");
    return;
  }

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
    if (data[row.category]) {
      data[row.category].push(row);
    }
  }

  render();
}

/* ==========================================
   NAVIGATION
========================================== */

$("#menuToggle")?.addEventListener("click", () => {
  $("#mainNav")?.classList.toggle("open");
});

$("#mainNav")
  ?.querySelectorAll("a")
  .forEach((a) => {
    a.addEventListener("click", () => {
      $("#mainNav")?.classList.remove("open");
    });
  });

if ($("#year")) {
  $("#year").textContent = new Date().getFullYear();
}

/* ==========================================
   CONTACT FORM
========================================== */

$("#contactForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const form = e.currentTarget;
  const status = $("#contactStatus");
  const submitButton = form.querySelector('button[type="submit"]');

  if (!isConfigured) {
    status.textContent =
      "Form kontak belum aktif. Silakan hubungi melalui media sosial.";
    return;
  }

  const f = new FormData(form);

  const name = String(f.get("name") || "").trim();
  const email = String(f.get("email") || "").trim();
  const message = String(f.get("message") || "").trim();

  if (!name || !email || !message) {
    status.textContent = "Mohon lengkapi semua kolom.";
    return;
  }

  if (name.length > 100 || email.length > 150 || message.length > 2000) {
    status.textContent = "Ada kolom yang melebihi batas karakter.";
    return;
  }

  submitButton.disabled = true;
  status.textContent = "Mengirim pesan...";

  try {
    const { error } = await supabase.from("messages").insert({
      name,
      email,
      message,
    });

    if (error) throw error;

    status.textContent = "Pesan berhasil dikirim. Terima kasih!";
    form.reset();
  } catch (error) {
    status.textContent = "Pesan belum terkirim. Coba lagi nanti.";
    console.error("Contact form:", error);
  } finally {
    submitButton.disabled = false;
  }
});

load();
