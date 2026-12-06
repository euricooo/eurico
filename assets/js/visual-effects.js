/* ==========================================================================
   Living Interactive layer — PRESENTATION ONLY.
   Does not read/write portfolio data, Supabase, auth, or forms' payloads.
   Modules: reveal · offscreen-pause · nav-active · scroll · pointer fx ·
            ripple · lightbox · form-status skin · small a11y helpers.
   All listeners are global and registered once (no per-element leaks);
   observers unobserve targets as soon as they are no longer needed.
   ========================================================================== */
(() => {
  "use strict";

  const doc = document;
  const root = doc.documentElement;
  const $ = (s, c = doc) => c.querySelector(s);
  const $$ = (s, c = doc) => Array.from(c.querySelectorAll(s));

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasIO = "IntersectionObserver" in window;

  /* ------------------------------------------------------------------ *
   * 1. Scroll reveal (stagger, also for items rendered later by app.js) *
   * ------------------------------------------------------------------ */
  const REVEAL = [
    [".section-heading", ""],
    [".about-lead", "from-left"],
    [".about-facts > .fact", ""],
    [".item-list > *", ""],
    [".page-hero .section-heading", ""],
    [".rc-list > *", ""],
    [".rc-grid > *", ""],
    [".tile-grid > *", ""],
    [".track-grid > *", ""],
    [".social-grid > *", ""],
    [".h-scroll > *", ""],
    [".stat-row > *", ""],
    [".strip-head", ""],
    [".duo-card", ""],
    [".about-photo", "from-left"],
    [".about-main", "from-right"],
    [".chat", ""],
    [".skills-grid > *", ""],
    [".project-grid > *", ""],
    [".certificate-list > *", ""],
    [".gallery-grid > *", ""],
    [".hobby-row", ""],
    [".donate-content", ""],
    [".contact-panel", ""],
    [".footer", ""],
  ];

  let revealIO = null;

  function tagReveal(el) {
    if (!revealIO || el.dataset.lvTagged) return;
    el.dataset.lvTagged = "1";
    const match = REVEAL.find(([sel]) => el.matches(sel));
    if (!match) return;
    const siblings = el.parentElement ? Array.from(el.parentElement.children) : [el];
    const idx = Math.max(0, siblings.indexOf(el));
    el.style.setProperty("--d", Math.min(idx, 7) * 70 + "ms");
    el.classList.add("lv-reveal");
    if (match[1]) el.classList.add(match[1]);
    revealIO.observe(el);
  }

  function initReveal() {
    if (reduceMotion || !hasIO) return;
    root.classList.add("lv-ready");
    revealIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          revealIO.unobserve(el);
          el.classList.add("is-in");
          // once the entrance is finished, hand the element back to its normal CSS
          const wait = parseInt(el.style.getPropertyValue("--d") || "0", 10) + 1000;
          setTimeout(() => {
            el.classList.remove("lv-reveal", "is-in", "from-left", "from-right");
            el.style.removeProperty("--d");
          }, wait);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    REVEAL.forEach(([sel]) => $$(sel).forEach(tagReveal));
  }

  /* Items are injected by site.js after Supabase responds → watch the lists. */
  let dynMO = null;
  function initDynamic() {
    const handle = (container) => {
      Array.from(container.children).forEach((child) => {
        tagReveal(child);
        prepZoom(child);
      });
    };
    if (!dynMO) {
      dynMO = new MutationObserver((muts) => {
        const seen = new Set();
        muts.forEach((m) => {
          if (m.target.nodeType === 1 && !seen.has(m.target)) {
            seen.add(m.target);
            handle(m.target);
          }
        });
      });
    }
    $$("[data-render]").forEach((c) => {
      handle(c);
      if (!c.dataset.lvObs) {
        c.dataset.lvObs = "1";
        dynMO.observe(c, { childList: true });
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 2. Pause looping animations of sections that are off-screen         *
   * ------------------------------------------------------------------ */
  let heroVisible = true;
  let offIO = null;
  function initOffscreenPause() {
    if (!hasIO) return;
    if (offIO) {
      $$("section, footer").forEach((s) => { if (!s.dataset.lvOff) { s.dataset.lvOff = "1"; offIO.observe(s); } });
      return;
    }
    const io = offIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          e.target.classList.toggle("lv-offscreen", !e.isIntersecting);
          if (e.target.id === "home") heroVisible = e.isIntersecting;
        });
      },
      { rootMargin: "140px 0px" }
    );
    $$("section, footer").forEach((s) => { s.dataset.lvOff = "1"; io.observe(s); });
    doc.addEventListener("visibilitychange", () => {
      root.classList.toggle("lv-hidden", doc.hidden);
    });
  }

  /* ------------------------------------------------------------------ *
   * 3. Navigation: active indicator, header state, aria                 *
   * ------------------------------------------------------------------ */
  function initNav() {
    const links = $$("#mainNav a[href^='#']");
    const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
    // "skills" has no nav link of its own → it belongs to "experience"
    const alias = { skills: "experience" };
    const ids = ["about", "experience", "skills", "projects", "certifications", "gallery", "donate", "contact"];
    const secs = ids.map((id) => doc.getElementById(id)).filter(Boolean);

    const refresh = () => {
      const mid = window.innerHeight * 0.45;
      let activeId = null;
      for (const sec of secs) {
        const r = sec.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) { activeId = alias[sec.id] || sec.id; break; }
      }
      links.forEach((a) => a.classList.toggle("is-active", a === byId.get(activeId)));
    };
    if (hasIO && secs.length) {
      // the observer only wakes us when a section crosses the middle band
      const io = new IntersectionObserver(refresh, { rootMargin: "-45% 0px -50% 0px" });
      secs.forEach((sec) => io.observe(sec));
      const home = doc.getElementById("home");
      if (home) io.observe(home);
      refresh();
    }
    const toggle = $("#menuToggle");
    const nav = $("#mainNav");
    if (toggle && nav) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", "mainNav");
      const sync = () => toggle.setAttribute("aria-expanded", String(nav.classList.contains("open")));
      new MutationObserver(sync).observe(nav, { attributes: true, attributeFilter: ["class"] });
      doc.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && nav.classList.contains("open")) nav.classList.remove("open");
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * 4. Scroll: progress bar, header shadow, hero parallax (one rAF)     *
   * ------------------------------------------------------------------ */
  function initScroll() {
    const bar = doc.createElement("div");
    bar.className = "lv-progress";
    bar.setAttribute("aria-hidden", "true");
    doc.body.appendChild(bar);
    const header = $(".site-header");
    const hv = () => $(".hero-visual");
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY || root.scrollTop;
      const max = Math.max(1, root.scrollHeight - window.innerHeight);
      bar.style.transform = "scaleX(" + Math.min(1, y / max).toFixed(4) + ")";
      if (header) header.classList.toggle("is-scrolled", y > 14);
      if (!reduceMotion && hv() && heroVisible && y < 900) {
        hv().style.setProperty("--sy", (y * 0.06).toFixed(1) + "px");
      }
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------ *
   * 5. Pointer effects (fine pointers only): glow, spotlight, tilt,     *
   *    hero parallax. One delegated listener, throttled by rAF.         *
   * ------------------------------------------------------------------ */
  function initPointer() {
    if (!finePointer || reduceMotion) return;
    const glow = doc.createElement("div");
    glow.className = "lv-cursor";
    glow.setAttribute("aria-hidden", "true");
    doc.body.appendChild(glow);

    const hv = () => $(".hero-visual");
    const SPOT = ".fact, .item-list > *, .skills-grid > *, .project-card, .certificate-item, .gallery-card, .hobby-row, .rc, .tile, .track-card, .social-card, .mini-card, .duo-card";
    let last = null;
    let raf = 0;
    let tiltEl = null;

    const resetTilt = (el) => {
      if (!el) return;
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };

    const frame = () => {
      raf = 0;
      if (!last) return;
      const { clientX: x, clientY: y, target } = last;
      glow.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      glow.classList.add("on");

      if (hv() && heroVisible) {
        const px = (x / window.innerWidth - 0.5) * 2;
        const py = (y / window.innerHeight - 0.5) * 2;
        hv().style.setProperty("--px", px.toFixed(3));
        hv().style.setProperty("--py", py.toFixed(3));
      }

      const card = target && target.closest ? target.closest(SPOT) : null;
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", x - r.left + "px");
        card.style.setProperty("--my", y - r.top + "px");
        if (card.classList.contains("project-card") && !card.classList.contains("lv-reveal")) {
          const nx = (x - r.left) / r.width - 0.5;
          const ny = (y - r.top) / r.height - 0.5;
          card.style.setProperty("--rx", (-ny * 5).toFixed(2) + "deg");
          card.style.setProperty("--ry", (nx * 6).toFixed(2) + "deg");
          if (tiltEl && tiltEl !== card) resetTilt(tiltEl);
          tiltEl = card;
        }
      }
      if (tiltEl && (!card || card !== tiltEl)) {
        resetTilt(tiltEl);
        tiltEl = null;
      }
    };

    doc.addEventListener("pointermove", (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      last = e;
      if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: true });
    doc.addEventListener("pointerleave", () => {
      glow.classList.remove("on");
      resetTilt(tiltEl);
      tiltEl = null;
    });
    doc.documentElement.addEventListener("mouseleave", () => glow.classList.remove("on"));
  }

  /* ------------------------------------------------------------------ *
   * 6. Button ripple                                                    *
   * ------------------------------------------------------------------ */
  function initRipple() {
    if (reduceMotion) return;
    doc.addEventListener("pointerdown", (e) => {
      const btn = e.target.closest && e.target.closest(".btn, .nav-contact");
      if (!btn || btn.disabled) return;
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2.2;
      const dot = doc.createElement("span");
      dot.className = "lv-rip";
      dot.setAttribute("aria-hidden", "true");
      dot.style.width = dot.style.height = size + "px";
      dot.style.left = e.clientX - r.left - size / 2 + "px";
      dot.style.top = e.clientY - r.top - size / 2 + "px";
      btn.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
      setTimeout(() => dot.remove(), 900);
    }, { passive: true });
  }

  /* ------------------------------------------------------------------ *
   * 7. Gallery lightbox (images only; videos keep their native controls)*
   * ------------------------------------------------------------------ */
  function prepZoom(node) {
    if (!node || node.nodeType !== 1) return;
    const targets = node.matches("[data-zoom]") ? [node] : Array.from(node.querySelectorAll("[data-zoom]"));
    targets.forEach((el) => {
      if (el.dataset.lvLb) return;
      el.dataset.lvLb = "1";
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", "Perbesar gambar" + (el.dataset.cap ? ": " + el.dataset.cap : ""));
    });
  }

  const lb = { el: null, img: null, cap: null, count: null, prev: null, next: null, items: [], i: 0, opener: null, x0: null };

  function buildLightbox() {
    if (lb.el) return;
    const el = doc.createElement("div");
    el.className = "lv-lightbox";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Galeri gambar");
    el.innerHTML =
      '<button type="button" class="lv-lb-btn lv-lb-close" aria-label="Tutup">✕</button>' +
      '<button type="button" class="lv-lb-btn lv-lb-prev" aria-label="Sebelumnya">←</button>' +
      '<button type="button" class="lv-lb-btn lv-lb-next" aria-label="Berikutnya">→</button>' +
      '<div class="lv-lb-stage"><img class="lv-lb-img" alt="" /><div class="lv-lb-cap"></div><div class="lv-lb-count"></div></div>';
    doc.body.appendChild(el);
    lb.el = el;
    lb.img = $(".lv-lb-img", el);
    lb.cap = $(".lv-lb-cap", el);
    lb.count = $(".lv-lb-count", el);
    lb.prev = $(".lv-lb-prev", el);
    lb.next = $(".lv-lb-next", el);

    $(".lv-lb-close", el).addEventListener("click", closeLightbox);
    lb.prev.addEventListener("click", () => step(-1));
    lb.next.addEventListener("click", () => step(1));
    el.addEventListener("click", (e) => {
      if (e.target === el || e.target.classList.contains("lv-lb-stage")) closeLightbox();
    });
    el.addEventListener("touchstart", (e) => { lb.x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener("touchend", (e) => {
      if (lb.x0 == null) return;
      const dx = e.changedTouches[0].clientX - lb.x0;
      lb.x0 = null;
      if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  function show(i) {
    const item = lb.items[i];
    if (!item) return;
    lb.i = i;
    lb.img.classList.remove("ready");
    const apply = () => {
      lb.img.src = item.src;
      lb.img.alt = item.alt;
      lb.cap.textContent = item.caption;
      lb.count.textContent = String(i + 1).padStart(2, "0") + " / " + String(lb.items.length).padStart(2, "0");
      lb.prev.hidden = lb.next.hidden = lb.items.length < 2;
    };
    // short fade between images
    setTimeout(apply, reduceMotion ? 0 : 120);
    lb.img.onload = () => lb.img.classList.add("ready");
    lb.img.onerror = () => lb.img.classList.add("ready");
    // preload neighbours
    [i - 1, i + 1].forEach((n) => {
      if (lb.items[n]) new Image().src = lb.items[n].src;
    });
  }

  function step(d) {
    if (lb.items.length < 2) return;
    show((lb.i + d + lb.items.length) % lb.items.length);
  }

  function onKey(e) {
    if (!lb.el || !lb.el.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "Tab") {
      const f = $$("button:not([hidden])", lb.el);
      if (!f.length) return;
      const first = f[0], lastB = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); lastB.focus(); }
      else if (!e.shiftKey && doc.activeElement === lastB) { e.preventDefault(); first.focus(); }
    }
  }

  function openLightbox(card) {
    const scope = card.closest("[data-lightbox]") || doc;
    const cards = $$("[data-zoom]", scope).filter((c) => c.dataset.zoom && c.dataset.zoom !== "#");
    const start = cards.indexOf(card);
    if (start < 0) return;
    buildLightbox();
    lb.items = cards.map((c) => {
      const im = c.querySelector("img");
      return { src: c.dataset.zoom, alt: (im && im.alt) || "", caption: c.dataset.cap || "" };
    });
    lb.opener = card;
    lb.el.classList.add("open");
    root.classList.add("lv-lock");
    doc.addEventListener("keydown", onKey);
    show(start);
    $(".lv-lb-close", lb.el).focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lb.el) return;
    lb.el.classList.remove("open");
    root.classList.remove("lv-lock");
    doc.removeEventListener("keydown", onKey);
    lb.img.classList.remove("ready");
    if (lb.opener && lb.opener.focus) lb.opener.focus({ preventScroll: true });
  }

  let lbBound = false;
  function initLightbox() {
    if (lbBound) return;
    lbBound = true;
    doc.addEventListener("click", (e) => {
      if (e.target.closest("video, a")) return;
      const card = e.target.closest("[data-zoom]");
      if (card) openLightbox(card);
    });
    doc.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest && e.target.closest("[data-zoom]");
      if (card && card === e.target) { e.preventDefault(); openLightbox(card); }
    });
  }

  /* ------------------------------------------------------------------ *
   * 8. Skins for text that app.js writes (status colour, plain h1)      *
   * ------------------------------------------------------------------ */
  function initFormStatus() {
    const el = $("#contactStatus");
    if (!el || el.dataset.lvSkin) return;
    el.dataset.lvSkin = "1";
    const skin = () => {
      const t = (el.textContent || "").trim();
      if (!t) { el.removeAttribute("data-state"); return; }
      let s = "info";
      if (/mengirim/i.test(t)) s = "loading";
      else if (/berhasil|terima kasih/i.test(t)) s = "success";
      else if (/belum|gagal|error|coba lagi/i.test(t)) s = "error";
      el.setAttribute("data-state", s);
    };
    new MutationObserver(skin).observe(el, { childList: true, characterData: true, subtree: true });
    skin();
  }

  function initHeroName() {
    const h1 = $("#heroName");
    if (!h1 || h1.dataset.lvName) return;
    h1.dataset.lvName = "1";
    const check = () => h1.classList.toggle("lv-plain-name", !h1.querySelector("span"));
    new MutationObserver(check).observe(h1, { childList: true });
    check();
  }

  /* ------------------------------------------------------------------ *
   * Boot                                                                *
   * ------------------------------------------------------------------ */
  function boot() {
    initReveal();
    initDynamic();
    initOffscreenPause();
    initNav();
    initScroll();
    initPointer();
    initRipple();
    initLightbox();
    initFormStatus();
    initHeroName();
    // dipanggil site.js setiap kali isi halaman diganti (navigasi halus)
    window.lvRescan = () => {
      REVEAL.forEach(([sel]) => $$(sel).forEach(tagReveal));
      initDynamic();
      initOffscreenPause();
      initFormStatus();
      initHeroName();
      const heroEl = doc.getElementById("home");
      heroVisible = !!heroEl;
    };
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
