(() => {
  "use strict";
  const slides = [...document.querySelectorAll(".hero-slide")];
  const buttons = [...document.querySelectorAll("[data-slide]")];
  const hero = document.querySelector(".hero");
  let current = 0;
  let timer = null;

  function show(index) {
    if (!slides.length) return;
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle("active", i === current));
    buttons.forEach((button, i) => {
      button.classList.toggle("active", i === current);
      button.setAttribute("aria-pressed", String(i === current));
    });
  }

  function start() {
    if (slides.length > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      stop();
      timer = window.setInterval(() => show(current + 1), 7000);
    }
  }
  function stop() {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
  }

  buttons.forEach(button => button.addEventListener("click", () => {
    show(Number(button.dataset.slide));
    start();
  }));
  hero?.addEventListener("mouseenter", stop);
  hero?.addEventListener("mouseleave", start);
  hero?.addEventListener("focusin", stop);
  hero?.addEventListener("focusout", start);
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
  show(0);
  start();

  const nav = document.querySelector(".landing-nav");
  const menuToggle = document.querySelector(".landing-menu-toggle");
  const links = document.querySelector(".landing-links");
  if (menuToggle && links) {
    menuToggle.addEventListener("click", () => {
      const open = links.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.textContent = open ? "Close" : "Menu";
    });
    links.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
      links.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.textContent = "Menu";
    }));
  }
  if (nav) {
    const update = () => nav.classList.toggle("is-scrolled", window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
  }
})();
