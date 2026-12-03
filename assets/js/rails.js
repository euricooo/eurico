/* Horizontal rails: bungkus list yang sudah ada jadi baris geser-samping.
   Elemen asli (id) tidak diganti → app.js / Supabase / visual-effects tetap jalan. */
(function () {
  "use strict";
  var doc = document;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IDS = ["experienceList", "educationList", "skillsList", "projectsList", "certificationsList", "galleryList"];

  function build(track) {
    var rail = doc.createElement("div");
    rail.className = "rail";
    var bar = doc.createElement("div");
    bar.className = "rail-bar";
    bar.innerHTML =
      '<div class="rail-progress" aria-hidden="true"><i></i></div>' +
      '<div class="rail-btns">' +
      '<button type="button" class="rail-btn" data-dir="-1" aria-label="Geser ke kiri">←</button>' +
      '<button type="button" class="rail-btn" data-dir="1" aria-label="Geser ke kanan">→</button>' +
      "</div>";
    track.parentNode.insertBefore(rail, track);
    rail.appendChild(bar);
    rail.appendChild(track);
    track.classList.add("rail-track");
    track.setAttribute("tabindex", "0");
    track.setAttribute("role", "region");
    var sec = track.closest("section");
    var h = sec && sec.querySelector("h2");
    track.setAttribute("aria-label", (h ? h.textContent.replace(/\s+/g, " ").trim() : "Konten") + " — geser ke samping");

    var prog = bar.querySelector(".rail-progress > i");
    var prev = bar.querySelector('[data-dir="-1"]');
    var next = bar.querySelector('[data-dir="1"]');

    function update() {
      var max = track.scrollWidth - track.clientWidth;
      var scrollable = max > 4;
      rail.classList.toggle("is-scrollable", scrollable);
      var left = track.scrollLeft;
      var atStart = left <= 2, atEnd = left >= max - 2;
      rail.classList.toggle("at-start", atStart);
      rail.classList.toggle("at-end", atEnd || !scrollable);
      prev.disabled = atStart;
      next.disabled = atEnd;
      if (scrollable) {
        var ratio = track.clientWidth / track.scrollWidth;
        var w = Math.max(ratio * 100, 12);
        prog.style.width = w + "%";
        prog.style.marginLeft = (max ? (left / max) * (100 - w) : 0) + "%";
      }
    }
    var raf = 0;
    function sched() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; update(); }); }

    track.addEventListener("scroll", sched, { passive: true });
    window.addEventListener("resize", sched);
    if ("ResizeObserver" in window) new ResizeObserver(sched).observe(track);
    new MutationObserver(sched).observe(track, { childList: true, subtree: true });
    track.addEventListener("load", sched, true); // gambar selesai dimuat → ukuran berubah

    function step(dir) {
      var first = track.firstElementChild;
      var w = first ? first.getBoundingClientRect().width + 16 : track.clientWidth * 0.8;
      var amount = Math.max(w, Math.round(track.clientWidth * 0.8));
      track.scrollBy({ left: dir * amount, behavior: reduce ? "auto" : "smooth" });
    }
    prev.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });

    track.addEventListener("keydown", function (e) {
      if (e.target !== track) return;
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });

    /* Mouse wheel vertikal tetap scroll halaman; Shift+wheel / trackpad horizontal = geser rail (native). */

    /* Drag dengan mouse (sentuhan sudah native) */
    var down = false, moved = false, sx = 0, sl = 0;
    track.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0 || !rail.classList.contains("is-scrollable")) return;
      if (e.target.closest("video, a, button")) return;
      down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
    });
    window.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add("is-dragging"); }
      if (moved) track.scrollLeft = sl - dx;
    });
    function end() {
      if (!down) return;
      down = false;
      track.classList.remove("is-dragging");
    }
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    // setelah drag, jangan picu klik (mis. lightbox galeri)
    track.addEventListener("click", function (e) {
      if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; }
    }, true);

    update();
  }

  function init() {
    IDS.forEach(function (id) {
      var el = doc.getElementById(id);
      if (el && !el.classList.contains("rail-track")) build(el);
    });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init);
  else init();
})();
