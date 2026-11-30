import { supabase, isConfigured } from "./supabase.js";

/* =====================================================
   PORTFOLIO APP
   Supabase + Vanilla JavaScript
===================================================== */

const $ = (selector) => document.querySelector(selector);

const esc = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char],
  );

const safeUrl = (value = "") => {
  try {
    const url = new URL(value, window.location.href);

    if (!["http:", "https:"].includes(url.protocol)) return "#";

    return url.href;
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

const data = Object.fromEntries(categories.map((key) => [key, []]));

let filteredGallery = [];
let currentLightboxIndex = 0;

/* =====================================================
   HELPERS
===================================================== */

function setText(selector, value) {
  const element = $(selector);

  if (element && value !== undefined && value !== null) {
    element.textContent = value;
  }
}

function emptyMessage(message) {
  return `<p class="empty-state">${esc(message)}</p>`;
}

function externalLink(url, label) {
  if (!url) return "";

  return `
    <a class="text-link"
       href="${safeUrl(url)}"
       target="_blank"
       rel="noopener noreferrer">
      ${esc(label)} ↗
    </a>
  `;
}

function getMediaUrl(item) {
  return item.image_url || item.file_url || "";
}

function isVideo(url = "") {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* =====================================================
   PROFILE
===================================================== */

function renderProfile() {
  const profile = data.profile[0];

  if (!profile) return;

  setText("#heroName", profile.title || "Eurico Daru Lumintang");
  setText(
    "#heroRole",
    profile.subtitle ||
      "IT Enthusiast · Network Technician · Informatics Student",
  );

  setText("#heroDesc", profile.description);
  setText("#aboutText", profile.description);
  setText("#heroLocation", profile.location || "Jakarta, Indonesia");

  const avatar = $("#heroAvatar");
  const placeholder = $("#heroAvatarPlaceholder");

  if (avatar && profile.image_url) {
    avatar.src = safeUrl(profile.image_url);
    avatar.alt = profile.title || "Foto profil";
    avatar.classList.remove("hidden");

    if (placeholder) {
      placeholder.classList.add("hidden");
    }
  }

  const cvButton = $("#heroCv");

  if (cvButton && profile.file_url) {
    cvButton.href = safeUrl(profile.file_url);
    cvButton.textContent = "Download CV ↗";
    cvButton.classList.remove("hidden");
    cvButton.target = "_blank";
    cvButton.rel = "noopener noreferrer";
  }
}

/* =====================================================
   PERSONAL STATISTICS
===================================================== */

function renderStatistics() {
  const target = $("#personalStats");

  if (!target) return;

  const statistics = [
    {
      label: "PROJECTS",
      value: data.projects.length,
      description: "Projects and works",
    },
    {
      label: "CERTIFICATIONS",
      value: data.certifications.length,
      description: "Certificates collected",
    },
    {
      label: "EXPERIENCE",
      value: data.experience.length,
      description: "Professional experiences",
    },
    {
      label: "TECHNOLOGIES",
      value: data.tech_stack.length,
      description: "Technologies explored",
    },
  ];

  target.innerHTML = statistics
    .map(
      (item) => `
        <article class="stat-card">
          <span class="mono-label">${esc(item.label)}</span>
          <h3>${item.value}</h3>
          <p>${esc(item.description)}</p>
        </article>
      `,
    )
    .join("");
}

/* =====================================================
   CURRENT STATUS
===================================================== */

function renderCurrentStatus() {
  const target = $("#currentStatusList");

  if (!target) return;

  target.innerHTML =
    data.current_status
      .map(
        (item) => `
          <article class="status-card">
            <span class="mono-label">
              ${esc(item.subtitle || "CURRENTLY")}
            </span>
            <h3>${esc(item.title)}</h3>
            ${
              item.description
                ? `<p>${esc(item.description)}</p>`
                : ""
            }
            ${externalLink(item.url, "More information")}
          </article>
        `,
      )
      .join("") || emptyMessage("Current status belum diatur.");
}

/* =====================================================
   EXPERIENCE AND EDUCATION
===================================================== */

function renderTimeline(items) {
  if (!items.length) {
    return emptyMessage("Belum ada konten.");
  }

  return items
    .map(
      (item) => `
        <article class="timeline-item">
          <span class="timeline-date">
            ${esc(item.date_label || "")}
          </span>

          <div>
            <h4>${esc(item.title)}</h4>

            <span class="org">
              ${esc(item.subtitle || "")}
            </span>

            ${
              item.description
                ? `<p>${esc(item.description)}</p>`
                : ""
            }

            ${externalLink(item.url, "More information")}
          </div>
        </article>
      `,
    )
    .join("");
}

function renderExperienceAndEducation() {
  const experience = $("#experienceList");
  const education = $("#educationList");

  if (experience) {
    experience.innerHTML = renderTimeline(data.experience);
  }

  if (education) {
    education.innerHTML = renderTimeline(data.education);
  }
}

/* =====================================================
   SKILLS
===================================================== */

function renderSkills() {
  const target = $("#skillsList");

  if (!target) return;

  target.innerHTML =
    data.skills
      .map(
        (item) => `
          <article class="skill-card">
            <span>${esc(item.date_label || "SKILL")}</span>
            <h4>${esc(item.title)}</h4>
            <p>${esc(item.description || item.subtitle || "")}</p>
          </article>
        `,
      )
      .join("") || emptyMessage("Belum ada skill yang ditambahkan.");
}

/* =====================================================
   TECH STACK
===================================================== */

function renderTechStack() {
  const target = $("#techStackList");

  if (!target) return;

  target.innerHTML =
    data.tech_stack
      .map(
        (item) => `
          <article class="tech-card">
            ${
              item.image_url
                ? `
                  <img
                    src="${safeUrl(item.image_url)}"
                    alt="${esc(item.title)}"
                    loading="lazy"
                    decoding="async"
                  >
                `
                : '<span class="tech-icon">◇</span>'
            }

            <h3>${esc(item.title)}</h3>

            <p>${esc(item.description || item.subtitle || "")}</p>

            ${
              item.date_label
                ? `<span class="tech-level">${esc(item.date_label)}</span>`
                : ""
            }

            ${externalLink(item.url, "Explore")}
          </article>
        `,
      )
      .join("") || emptyMessage("Tech Stack belum ditambahkan.");
}

/* =====================================================
   EDITING APPLICATIONS
===================================================== */

function renderEditingApps() {
  const target = $("#editingAppsList");

  if (!target) return;

  target.innerHTML =
    data.editing_apps
      .map(
        (item) => `
          <article class="editing-app-card">
            ${
              item.image_url
                ? `
                  <img
                    src="${safeUrl(item.image_url)}"
                    alt="${esc(item.title)}"
                    loading="lazy"
                    decoding="async"
                  >
                `
                : '<span class="app-icon">✧</span>'
            }

            <h3>${esc(item.title)}</h3>

            <p>${esc(item.description || item.subtitle || "")}</p>

            ${
              item.date_label
                ? `<span class="app-level">${esc(item.date_label)}</span>`
                : ""
            }

            ${externalLink(item.url, "Visit website")}
          </article>
        `,
      )
      .join("") ||
    emptyMessage("Editing Applications belum ditambahkan.");
}

/* =====================================================
   PROJECTS
===================================================== */

function renderProjects() {
  const target = $("#projectsList");

  if (!target) return;

  target.innerHTML =
    data.projects
      .map(
        (item) => `
          <article class="project-card">
            <div class="project-image">
              ${
                item.image_url
                  ? `
                    <img
                      src="${safeUrl(item.image_url)}"
                      alt="${esc(item.title)}"
                      loading="lazy"
                      decoding="async"
                    >
                  `
                  : '<span class="project-placeholder">PROJECT / STUDY</span>'
              }
            </div>

            <div class="project-info">
              <div class="project-meta">
                <span>${esc(item.subtitle || "PROJECT")}</span>
                <span>${esc(item.date_label || "")}</span>
              </div>

              <h3>${esc(item.title)}</h3>

              <p>${esc(item.description || "")}</p>

              ${externalLink(item.url, "View project")}
            </div>
          </article>
        `,
      )
      .join("") || emptyMessage("Belum ada proyek.");
}

/* =====================================================
   CERTIFICATIONS
===================================================== */

function renderCertifications() {
  const target = $("#certificationsList");

  if (!target) return;

  target.innerHTML =
    data.certifications
      .map(
        (item) => `
          <article class="certificate-item">
            <div class="cert-icon">✧</div>

            <div>
              <h3>${esc(item.title)}</h3>

              <p>
                ${esc(item.subtitle || "")}
                ${
                  item.description
                    ? " · " + esc(item.description)
                    : ""
                }
              </p>

              ${externalLink(item.file_url || item.url, "View certificate")}
            </div>

            <span class="cert-date">
              ${esc(item.date_label || "")}
            </span>
          </article>
        `,
      )
      .join("") || emptyMessage("Belum ada sertifikat.");
}

/* =====================================================
   ADVANCED GALLERY
===================================================== */

function getGalleryCategories() {
  return [
    ...new Set(
      data.gallery.map((item) => item.subtitle || "Other"),
    ),
  ];
}

function renderGalleryFilters() {
  const target = $("#galleryFilters");

  if (!target) return;

  const categories = getGalleryCategories();

  target.innerHTML = `
    <button type="button" class="gallery-filter active" data-filter="all">
      All
    </button>

    ${categories
      .map(
        (category) => `
          <button
            type="button"
            class="gallery-filter"
            data-filter="${esc(category)}"
          >
            ${esc(category)}
          </button>
        `,
      )
      .join("")}
  `;

  target.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      target.querySelectorAll(".gallery-filter").forEach((item) => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      renderGallery(button.dataset.filter);
    });
  });
}

function renderGallery(filter = "all") {
  const target = $("#galleryList");

  if (!target) return;

  filteredGallery =
    filter === "all"
      ? [...data.gallery]
      : data.gallery.filter(
          (item) => (item.subtitle || "Other") === filter,
        );

  target.innerHTML =
    filteredGallery
      .map((item, index) => {
        const media = getMediaUrl(item);

        if (!media) return "";

        return `
          <button
            type="button"
            class="gallery-item"
            data-gallery-index="${index}"
            aria-label="Lihat ${esc(item.title)}"
          >
            ${
              isVideo(media)
                ? `
                  <video
                    src="${safeUrl(media)}"
                    muted
                    preload="metadata"
                    playsinline
                  ></video>
                `
                : `
                  <img
                    src="${safeUrl(media)}"
                    alt="${esc(item.title)}"
                    loading="lazy"
                    decoding="async"
                  >
                `
            }

            <span class="gallery-item-caption">
              ${esc(item.title)}
            </span>
          </button>
        `;
      })
      .join("") || emptyMessage("Belum ada foto atau video.");

  target.querySelectorAll("[data-gallery-index]").forEach((button) => {
    button.addEventListener("click", () => {
      openLightbox(Number(button.dataset.galleryIndex));
    });
  });
}

/* =====================================================
   LIGHTBOX
===================================================== */

function openLightbox(index) {
  const lightbox = $("#galleryLightbox");
  const content = $("#lightboxContent");
  const caption = $("#lightboxCaption");

  if (!lightbox || !content || !filteredGallery.length) return;

  currentLightboxIndex =
    (index + filteredGallery.length) % filteredGallery.length;

  const item = filteredGallery[currentLightboxIndex];
  const media = getMediaUrl(item);

  if (!media) return;

  content.innerHTML = isVideo(media)
    ? `
      <video
        src="${safeUrl(media)}"
        controls
        autoplay
        playsinline
      ></video>
    `
    : `
      <img
        src="${safeUrl(media)}"
        alt="${esc(item.title)}"
      >
    `;

  if (caption) {
    caption.textContent = item.title || "";
  }

  lightbox.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  const lightbox = $("#galleryLightbox");
  const content = $("#lightboxContent");

  if (!lightbox) return;

  lightbox.classList.add("hidden");

  if (content) content.innerHTML = "";

  document.body.style.overflow = "";
}

function moveLightbox(direction) {
  if (!filteredGallery.length) return;

  openLightbox(currentLightboxIndex + direction);
}

$("#lightboxClose")?.addEventListener("click", closeLightbox);
$("#lightboxPrev")?.addEventListener("click", () => moveLightbox(-1));
$("#lightboxNext")?.addEventListener("click", () => moveLightbox(1));

$("#galleryLightbox")?.addEventListener("click", (event) => {
  if (event.target.id === "galleryLightbox") {
    closeLightbox();
  }
});

document.addEventListener("keydown", (event) => {
  const lightbox = $("#galleryLightbox");

  if (!lightbox || lightbox.classList.contains("hidden")) return;

  if (event.key === "Escape") closeLightbox();
  if (event.key === "ArrowLeft") moveLightbox(-1);
  if (event.key === "ArrowRight") moveLightbox(1);
});

/* =====================================================
   HOBBIES
===================================================== */

function renderHobbies() {
  const target = $("#hobbiesList");

  if (!target) return;

  target.innerHTML =
    data.hobbies
      .map(
        (item) => `
          <span class="hobby-tag">${esc(item.title)}</span>
        `,
      )
      .join("") || emptyMessage("Belum ada hobi.");
}

/* =====================================================
   CURRENTLY LISTENING
===================================================== */

function renderCurrentlyListening() {
  const target = $("#currentlyListening");

  if (!target) return;

  const item = data.currently_listening[0];

  if (!item) {
    target.innerHTML = emptyMessage("Belum ada lagu yang ditampilkan.");
    return;
  }

  target.innerHTML = `
    ${
      item.image_url
        ? `
          <img
            src="${safeUrl(item.image_url)}"
            alt="${esc(item.title)}"
            loading="lazy"
            decoding="async"
          >
        `
        : ""
    }

    <div>
      <span class="mono-label">NOW PLAYING</span>
      <h3>${esc(item.title)}</h3>
      <p>${esc(item.subtitle || "Unknown artist")}</p>
      ${externalLink(item.url, "Listen")}
    </div>
  `;
}

/* =====================================================
   SOCIAL LINKS AND CV
===================================================== */

function renderSocialLinks() {
  const target = $("#socialLinks");

  if (!target) return;

  target.innerHTML =
    data.social
      .map(
        (item) => `
          <a
            href="${safeUrl(item.url)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            ${esc(item.title)} ↗
          </a>
        `,
      )
      .join("") || "";
}

function renderCv() {
  const cv = data.cv[0];
  const button = $("#heroCv");

  if (!cv || !button || !cv.file_url) return;

  button.href = safeUrl(cv.file_url);
  button.textContent = "Download CV ↗";
  button.classList.remove("hidden");
  button.target = "_blank";
  button.rel = "noopener noreferrer";
}

/* =====================================================
   GUESTBOOK
===================================================== */

function renderGuestbook(messages) {
  const target = $("#guestbookList");

  if (!target) return;

  target.innerHTML =
    messages
      .map(
        (item) => `
          <article class="guestbook-message">
            <h3>${esc(item.name)}</h3>
            <p>${esc(item.message)}</p>
            <time datetime="${esc(item.created_at)}">
              ${esc(formatDate(item.created_at))}
            </time>
          </article>
        `,
      )
      .join("") || emptyMessage("Belum ada pesan. Jadilah yang pertama!");
}

async function loadGuestbook() {
  const target = $("#guestbookList");

  if (!target) return;

  if (!isConfigured) {
    target.innerHTML = emptyMessage("Guestbook belum dikonfigurasi.");
    return;
  }

  const { data: messages, error } = await supabase
    .from("guestbook")
    .select("id, name, message, created_at")
    .eq("is_approved", true)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    console.error("Guestbook:", error.message);
    target.innerHTML = emptyMessage("Pesan guestbook belum dapat dimuat.");
    return;
  }

  renderGuestbook(messages || []);
}

$("#guestbookForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const status = $("#guestbookStatus");
  const button = form.querySelector('button[type="submit"]');

  if (!isConfigured) {
    status.textContent = "Guestbook belum dapat digunakan.";
    return;
  }

  const formData = new FormData(form);
  const name = String(formData.get("name") || "").trim();
  const message = String(formData.get("message") || "").trim();

  if (!name || !message) {
    status.textContent = "Mohon isi nama dan pesan.";
    return;
  }

  if (name.length > 100 || message.length > 500) {
    status.textContent = "Pesan melebihi batas karakter.";
    return;
  }

  button.disabled = true;
  status.textContent = "Mengirim pesan...";

  try {
    const { error } = await supabase.from("guestbook").insert({
      name,
      message,
      is_approved: false,
    });

    if (error) throw error;

    status.textContent =
      "Pesan berhasil dikirim dan menunggu persetujuan admin.";

    form.reset();
  } catch (error) {
    console.error("Guestbook submission:", error);
    status.textContent = "Pesan gagal dikirim. Silakan coba lagi.";
  } finally {
    button.disabled = false;
  }
});

/* =====================================================
   CONTACT FORM
===================================================== */

$("#contactForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const status = $("#contactStatus");
  const button = form.querySelector('button[type="submit"]');

  if (!isConfigured) {
    status.textContent = "Form kontak belum aktif.";
    return;
  }

  const formData = new FormData(form);

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const message = String(formData.get("message") || "").trim();

  if (!name || !email || !message) {
    status.textContent = "Mohon lengkapi semua kolom.";
    return;
  }

  if (
    name.length > 100 ||
    email.length > 254 ||
    message.length > 3000
  ) {
    status.textContent = "Ada kolom yang melebihi batas karakter.";
    return;
  }

  button.disabled = true;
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
    console.error("Contact form:", error);
    status.textContent = "Pesan gagal dikirim. Coba lagi nanti.";
  } finally {
    button.disabled = false;
  }
});

/* =====================================================
   PAGE VIEW ANALYTICS
===================================================== */

async function recordPageView() {
  if (!isConfigured) return;

  try {
    const storageKey = "portfolio_analytics_session";

    let sessionId = sessionStorage.getItem(storageKey);

    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem(storageKey, sessionId);
    }

    const { error } = await supabase.from("page_views").insert({
      session_id: sessionId,
      page_path: window.location.pathname,
    });

    if (error) {
      console.warn("Analytics:", error.message);
    }
  } catch (error) {
    console.warn("Analytics tidak dapat direkam:", error);
  }
}

/* =====================================================
   NAVIGATION
===================================================== */

const navToggle = $("#navToggle");
const mainNav = $("#mainNav");

navToggle?.addEventListener("click", () => {
  const isOpen = mainNav?.classList.toggle("open");

  navToggle.setAttribute("aria-expanded", String(Boolean(isOpen)));
});

mainNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    navToggle?.setAttribute("aria-expanded", "false");
  });
});

/* =====================================================
   FOOTER
===================================================== */

setText("#footerYear", new Date().getFullYear());

/* =====================================================
   RENDER ALL
===================================================== */

function render() {
  renderProfile();
  renderStatistics();
  renderCurrentStatus();
  renderExperienceAndEducation();
  renderSkills();
  renderTechStack();
  renderEditingApps();
  renderProjects();
  renderCertifications();

  renderGalleryFilters();
  renderGallery();

  renderHobbies();
  renderCurrentlyListening();
  renderSocialLinks();
  renderCv();
}

/* =====================================================
   LOAD SUPABASE DATA
===================================================== */

async function loadPortfolio() {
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
    console.error("Gagal memuat portfolio:", error.message);
    return;
  }

  for (const key of categories) {
    data[key] = [];
  }

  for (const row of rows || []) {
    if (data[row.category]) {
      data[row.category].push(row);
    }
  }

  render();
}

/* =====================================================
   INITIALIZE
===================================================== */

async function initialize() {
  await Promise.allSettled([
    loadPortfolio(),
    loadGuestbook(),
    recordPageView(),
  ]);
}

initialize();
