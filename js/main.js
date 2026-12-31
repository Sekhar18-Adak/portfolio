"use strict";

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".site-nav");

function closeMenu() {
  if (!menuButton || !navigation) return;
  menuButton.setAttribute("aria-expanded", "false");
  navigation.classList.remove("open");
}

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    navigation.classList.toggle("open", !isOpen);
  });
  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
  document.addEventListener("click", (event) => {
    if (!navigation.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
}

if (navigation && document.querySelector("#overview")) {
  const sectionLinks = [...navigation.querySelectorAll('a[href^="#"]')];
  function updateNavigation() {
    const current = sectionLinks.reduce((selected, link) => {
      const section = document.querySelector(link.getAttribute("href"));
      return section && section.getBoundingClientRect().top <= 150 ? link : selected;
    }, sectionLinks[0]);
    sectionLinks.forEach((link) => {
      link.classList.toggle("active", link === current);
      if (link === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", updateNavigation, { passive: true });
  window.addEventListener("resize", updateNavigation);
  updateNavigation();
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

// The two sides share one motion control, including the background animation.
const hero = document.querySelector(".hero");
const showcase = document.querySelector(".hero-showcase");
if (hero && showcase) {
  const rotor = showcase.querySelector(".showcase-rotor");
  const stage = showcase.querySelector(".showcase-stage");
  const front = showcase.querySelector(".showcase-front");
  const back = showcase.querySelector(".showcase-back");
  const dots = [...showcase.querySelectorAll(".view-dot")];
  const label = showcase.querySelector("[data-view-label]");
  const motionButton = showcase.querySelector("[data-toggle-motion]");
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let development = false;
  let paused = preference.matches;
  let visible = true;
  let timer;
  let scrollFlipping = false;
  let scrollTriggered = false;
  let scrollMidpoint;
  let scrollFinish;
  let scrollTarget;
  let lastScrollY = window.scrollY;

  function showView(nextDevelopment) {
    development = nextDevelopment;
    rotor.classList.toggle("is-development", development);
    front.setAttribute("aria-hidden", String(development));
    back.setAttribute("aria-hidden", String(!development));
    front.inert = development;
    back.inert = !development;
    dots.forEach((dot, index) => dot.classList.toggle("current", index === Number(development)));
    label.textContent = development ? "Development view" : "Market view";
  }

  function restartRotation() {
    window.clearInterval(timer);
    if (paused || !visible || document.hidden || scrollFlipping) return;
    timer = window.setInterval(() => {
      showView(!development);
    }, 6000);
  }

  function finishScrollFlip() {
    if (!scrollFlipping) return;
    window.clearTimeout(scrollMidpoint);
    window.clearTimeout(scrollFinish);
    showView(scrollTarget);
    stage.classList.remove("is-scroll-flipping");
    scrollFlipping = false;
    restartRotation();
  }

  function startScrollFlip() {
    scrollFlipping = true;
    scrollTarget = !development;
    window.clearInterval(timer);
    stage.classList.add("is-scroll-flipping");
    showcase.classList.add("is-scroll-lowered");
    // Change the visible side as the card turns edge-on.
    scrollMidpoint = window.setTimeout(() => showView(scrollTarget), 380);
    scrollFinish = window.setTimeout(finishScrollFlip, 820);
  }

  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    if (y <= 8) {
      finishScrollFlip();
      scrollTriggered = false;
      showcase.classList.remove("is-scroll-lowered");
    } else if (y > 24 && y > lastScrollY && !scrollTriggered) {
      const bounds = stage.getBoundingClientRect();
      if (paused || preference.matches) scrollTriggered = true;
      else if (bounds.top < window.innerHeight && bounds.bottom > 100) {
        scrollTriggered = true;
        startScrollFlip();
      }
    }
    lastScrollY = y;
  }, { passive: true });

  showcase.querySelector("[data-switch-view]").addEventListener("click", () => {
    finishScrollFlip();
    showView(!development);
    restartRotation();
  });

  function updateMotionButton() {
    motionButton.textContent = paused ? "Resume motion" : "Pause motion";
    motionButton.setAttribute("aria-pressed", String(paused));
  }

  const background = createHeroBackground(hero.querySelector("canvas"));
  function syncMotion() {
    if (paused) finishScrollFlip();
    document.documentElement.classList.toggle("motion-paused", paused);
    updateMotionButton();
    restartRotation();
    background?.setRunning(!paused && visible && !document.hidden);
  }

  motionButton.addEventListener("click", () => {
    paused = !paused;
    syncMotion();
  });
  preference.addEventListener("change", (event) => {
    paused = event.matches;
    syncMotion();
  });
  document.addEventListener("visibilitychange", syncMotion);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncMotion();
    });
    observer.observe(hero);
  }
  syncMotion();
}

// Reveal content as it enters the viewport. Without JavaScript it remains visible.
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -32px 0px" });

  document.querySelectorAll(".section-heading, .about-grid, .experience-grid, .record-list, .skill-groups, .contact-inner, .project-card").forEach((element) => {
    if (element.getBoundingClientRect().top <= window.innerHeight) return;
    element.classList.add("scroll-reveal");
    revealObserver.observe(element);
  });
}

function createHeroBackground(canvas) {
  const context = canvas?.getContext("2d");
  if (!context) return null;
  let width = 0;
  let height = 0;
  let running = false;
  let frame = 0;
  let elapsed = 0;
  let previousTime = 0;

  function draw() {
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    context.font = "11px Consolas, monospace";
    const spacing = 40;
    for (let x = 14, column = 0; x < width; x += spacing, column += 1) {
      const offset = (column * 47 + elapsed * (9 + column % 4)) % (height + 100);
      for (let row = 0; row < 7; row += 1) {
        const y = offset - row * 17;
        if (y < 0 || y > height) continue;
        context.fillStyle = `rgba(85, 230, 194, ${0.18 - row * 0.019})`;
        const digit = Math.abs(Math.floor(column * 13 + row * 7 + elapsed * 0.8)) % 2;
        context.fillText(String(digit), x, y);
      }
    }
    for (let line = 0; line < 2; line += 1) {
      context.beginPath();
      for (let x = 0; x <= width + 8; x += 8) {
        const wave = Math.sin(x / 55 + elapsed * 0.65 + line * 2) * 13
          + Math.sin(x / 24 - elapsed * 0.35) * 5;
        const y = height * (0.82 - line * 0.15) - (x / width) * height * 0.13 + wave;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.strokeStyle = line === 0 ? "rgba(85,230,194,.23)" : "rgba(112,169,234,.15)";
      context.lineWidth = 1.4;
      context.stroke();
    }
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }

  function tick(time) {
    if (!running) return;
    if (!previousTime || time - previousTime >= 33) {
      if (previousTime) elapsed += Math.min(time - previousTime, 100) / 1000;
      previousTime = time;
      draw();
    }
    frame = window.requestAnimationFrame(tick);
  }

  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  resize();
  return {
    setRunning(next) {
      if (running === next) return;
      running = next;
      previousTime = 0;
      window.cancelAnimationFrame(frame);
      if (running) frame = window.requestAnimationFrame(tick);
      else draw();
    }
  };
}

