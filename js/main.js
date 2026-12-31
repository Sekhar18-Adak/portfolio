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

// A fixed canvas keeps the market animation visible on every page.
const backgroundPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let savedMotionPause = false;
try { savedMotionPause = localStorage.getItem("portfolio-motion-paused") === "true"; } catch {}
let motionPaused = backgroundPreference.matches || savedMotionPause;
const siteBackground = createSiteBackground();
let syncHeroMotion = () => {};
let updateGlobalMotionControl = () => {};
const syncRoleAnimation = createRoleAnimation(document.querySelector("[data-role-text]"));

function rememberMotionPause() {
  try { localStorage.setItem("portfolio-motion-paused", String(motionPaused)); } catch {}
}

function syncBackgroundMotion() {
  document.documentElement.classList.toggle("motion-paused", motionPaused);
  siteBackground?.setRunning(!motionPaused && !document.hidden);
  updateGlobalMotionControl();
  syncRoleAnimation();
}

document.addEventListener("visibilitychange", syncBackgroundMotion);
syncBackgroundMotion();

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
  let development = false;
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
    if (motionPaused || !visible || document.hidden || scrollFlipping) return;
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
      if (motionPaused || backgroundPreference.matches) scrollTriggered = true;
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
    motionButton.textContent = motionPaused ? "Resume motion" : "Pause motion";
    motionButton.setAttribute("aria-pressed", String(motionPaused));
  }

  function syncMotion() {
    if (motionPaused) finishScrollFlip();
    syncBackgroundMotion();
    updateMotionButton();
    restartRotation();
  }
  syncHeroMotion = syncMotion;

  motionButton.addEventListener("click", () => {
    motionPaused = !motionPaused;
    savedMotionPause = motionPaused;
    rememberMotionPause();
    syncMotion();
  });
  backgroundPreference.addEventListener("change", (event) => {
    motionPaused = event.matches || savedMotionPause;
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
} else {
  backgroundPreference.addEventListener("change", (event) => {
    motionPaused = event.matches || savedMotionPause;
    syncBackgroundMotion();
  });
}

if (siteBackground) {
  const control = document.createElement("button");
  control.type = "button";
  control.className = "background-toggle";
  function updateControl() {
    control.textContent = motionPaused ? "Resume motion" : "Pause motion";
    control.setAttribute("aria-pressed", String(motionPaused));
  }
  updateGlobalMotionControl = updateControl;
  control.addEventListener("click", () => {
    motionPaused = !motionPaused;
    savedMotionPause = motionPaused;
    rememberMotionPause();
    syncBackgroundMotion();
    syncHeroMotion();
  });
  updateControl();
  document.body.append(control);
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

  document.querySelectorAll(".section-heading, .about-grid, .experience-grid, .record-list, .skill-groups, .contact-inner, .project-card, .contact-layout, .contact-intro, .project-intro").forEach((element) => {
    if (element.getBoundingClientRect().top <= window.innerHeight) return;
    element.classList.add("scroll-reveal");
    revealObserver.observe(element);
  });
}

function createRoleAnimation(text) {
  if (!text) return () => {};
  const host = text.closest(".hero-title-accent");
  const roles = ["Backend Developer", "Market Enthusiast"];
  let roleIndex = 0, length = roles[0].length, deleting = true;
  let running = null, visible = true, timer;

  function tick() {
    if (!running) return;
    if (deleting) {
      length -= 1;
      text.textContent = roles[roleIndex].slice(0, length);
      if (length === 0) {
        roleIndex = (roleIndex + 1) % roles.length;
        deleting = false;
        timer = window.setTimeout(tick, 200);
      } else timer = window.setTimeout(tick, 45);
    } else {
      length += 1;
      text.textContent = roles[roleIndex].slice(0, length);
      if (length === roles[roleIndex].length) {
        deleting = true;
        timer = window.setTimeout(tick, 2400);
      } else timer = window.setTimeout(tick, 75);
    }
  }

  function sync() {
    const enabled = !motionPaused && !backgroundPreference.matches && !document.hidden && visible;
    if (enabled === running) return;
    running = enabled;
    window.clearTimeout(timer);
    host.classList.toggle("is-typing", enabled);
    if (!enabled) {
      text.textContent = backgroundPreference.matches ? roles.join(" & ") : roles[roleIndex];
      return;
    }
    roleIndex = 0;
    length = roles[0].length;
    deleting = true;
    text.textContent = roles[0];
    timer = window.setTimeout(tick, 2400);
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(host);
  }
  return sync;
}

function createSiteBackground() {
  const canvas = document.querySelector(".hero-background") || document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return null;
  canvas.className = "site-background";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  let width = 0, height = 0, elapsed = 0, previousTime = 0, frame = 0;
  let running = false;

  function draw() {
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    const scroll = window.scrollY || 0;
    const parallax = scroll * 0.35;

    // Fine chart grid that follows the page as it scrolls.
    context.lineWidth = 1;
    context.strokeStyle = "rgba(112, 169, 190, .065)";
    context.beginPath();
    for (let x = 24; x < width; x += 48) {
      context.moveTo(x, 0);
      context.lineTo(x, height);
    }
    const gridOffset = parallax % 48;
    for (let y = -gridOffset; y < height; y += 48) {
      context.moveTo(0, y);
      context.lineTo(width, y);
    }
    context.stroke();

    // Scrolling OHLC candles with wicks, alternating between rises and falls.
    const step = width < 600 ? 22 : 26;
    const drift = elapsed * 7;
    const firstIndex = Math.floor(drift / step);
    const shift = drift % step;
    const bandHeight = 350;
    const firstBand = Math.floor(parallax / bandHeight) - 1;
    const lastBand = Math.ceil((parallax + height) / bandHeight);
    function price(index, band) {
      return 175 + Math.sin(index * .17 + band * 1.8) * 47
        + Math.sin(index * .51 + band * .7) * 17
        + Math.sin(index * 1.37 + band) * 8;
    }
    for (let band = firstBand; band <= lastBand; band += 1) {
      const base = band * bandHeight - parallax;
      for (let column = -1; column <= Math.ceil(width / step) + 1; column += 1) {
        const index = firstIndex + column;
        const x = column * step - shift;
        const open = base + price(index - 1, band);
        const close = base + price(index, band);
        const wick = 4 + Math.abs(Math.sin(index * 2.3 + band)) * 8;
        const edge = Math.abs(x / width * 2 - 1);
        const alpha = .13 + Math.min(edge, 1) * .12;
        const color = close < open ? `rgba(85, 230, 194, ${alpha})` : `rgba(235, 112, 112, ${alpha})`;
        context.strokeStyle = color;
        context.fillStyle = color;
        context.lineWidth = 1.3;
        context.beginPath();
        context.moveTo(x, Math.min(open, close) - wick);
        context.lineTo(x, Math.max(open, close) + wick);
        context.stroke();
        context.fillRect(x - 4, Math.min(open, close), 8, Math.max(2, Math.abs(open - close)));
      }
    }

    // Sparse binary streams remain behind the page content.
    context.font = "11px Consolas, monospace";
    for (let x = 18, column = 0; x < width; x += 105, column += 1) {
      const range = height + 100;
      const offset = ((column * 97 + elapsed * (9 + column % 3) - scroll * .15) % range + range) % range;
      for (let row = 0; row < 5; row += 1) {
        const y = offset - row * 16;
        if (y < 0 || y > height) continue;
        context.fillStyle = `rgba(85, 230, 194, ${.16 - row * .025})`;
        context.fillText(String(Math.floor(column * 13 + row * 7 + elapsed * .8) % 2), x, y);
      }
    }
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }

  function tick(time) {
    if (!running) return;
    if (!previousTime || time - previousTime >= 40) {
      if (previousTime) elapsed += Math.min(time - previousTime, 100) / 1000;
      previousTime = time;
      draw();
    }
    frame = window.requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize, { passive: true });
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

