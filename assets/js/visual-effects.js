/* Presentation-only motion. Does not read, write, or modify portfolio content. */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("reveal-ready");
  const targets = document.querySelectorAll(
    ".content-section .section-heading, .content-section .about-grid, .content-section .timeline-grid, .content-section .item-list, .content-section .skills-grid, .content-section .project-grid, .content-section .certificate-list, .content-section .gallery-grid, .content-section .hobby-row, .donate-content, .contact-panel"
  );
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  targets.forEach((target) => observer.observe(target));
})();