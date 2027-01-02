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

// The coding background runs on every page.
const backgroundPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let savedMotionPause = false;
try { savedMotionPause = localStorage.getItem("portfolio-motion-paused") === "true"; } catch {}
let motionPaused = backgroundPreference.matches || savedMotionPause;
const siteBackground = createSiteBackground();

function syncBackgroundMotion() {
  document.documentElement.classList.toggle("motion-paused", motionPaused);
  siteBackground?.setRunning(!motionPaused && !document.hidden);
  updateMotionControl();
  document.dispatchEvent(new Event("portfolio-motion-change"));
}

let updateMotionControl = () => {};
document.addEventListener("visibilitychange", syncBackgroundMotion);
backgroundPreference.addEventListener("change", (event) => {
  motionPaused = event.matches || savedMotionPause;
  syncBackgroundMotion();
});

if (siteBackground) {
  const control = document.createElement("button");
  control.type = "button";
  control.className = "background-toggle";
  updateMotionControl = () => {
    control.textContent = motionPaused ? "Resume motion" : "Pause motion";
    control.setAttribute("aria-pressed", String(motionPaused));
  };
  control.addEventListener("click", () => {
    motionPaused = !motionPaused;
    savedMotionPause = motionPaused;
    try { localStorage.setItem("portfolio-motion-paused", String(motionPaused)); } catch {}
    syncBackgroundMotion();
  });
  document.body.append(control);
}
syncBackgroundMotion();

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

function createSiteBackground() {
  const canvas = document.querySelector(".site-background") || document.createElement("canvas");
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

    // A subtle grid follows the page as it scrolls.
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

    // Slowly drifting source-code lines in the background.
    const snippets = [
      ["const ", "app = express();"],
      ["async function ", "handleRequest(req) {"],
      ["await ", "db.query(sql);"],
      ["return ", "res.json({ status: \"ok\" });"],
      ["export default ", "router;"],
      ["router.get", "(\"/health\", handler);"],
      ["const ", "result = await service.run();"],
      ["try ", "{ await next(); } catch (error) {"]
    ];
    context.font = "12px Consolas, monospace";
    const rowHeight = 88;
    const firstRow = Math.floor(parallax / rowHeight) - 1;
    const lastRow = Math.ceil((parallax + height) / rowHeight);
    for (let row = firstRow; row <= lastRow; row += 1) {
      const parts = snippets[((row % snippets.length) + snippets.length) % snippets.length];
      const lineWidth = (parts[0].length + parts[1].length) * 7.3;
      const range = width + lineWidth + 40;
      const x = ((row * 137 + elapsed * 4) % range + range) % range - lineWidth;
      const y = row * rowHeight - parallax + 38;
      context.fillStyle = "rgba(151, 136, 235, .19)";
      context.fillText(parts[0], x, y);
      context.fillStyle = "rgba(85, 230, 194, .17)";
      context.fillText(parts[1], x + parts[0].length * 7.3, y);
    }

    // Sparse binary streams add movement without covering the content.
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

// Keep the role text and the two workspace faces in sync.
function initializeHeroShowcase() {
  const showcase = document.querySelector("[data-hero-showcase]");
  if (!showcase) return;
  const role = document.querySelector("[data-role-text]");
  const faces = [...showcase.querySelectorAll("[data-flip-face]")];
  const next = showcase.querySelector("[data-showcase-next]");
  const position = showcase.querySelector("[data-showcase-position]");
  const roles = ["Backend Developer", "AI Engineer"];
  const labels = ["Backend", "AI development"];
  let current = 0;
  let visible = true;
  let autoTimer;
  let typingTimer;
  let scrollEndTimer;
  let lastScroll = window.scrollY;
  let scrollDistance = 0;
  let scrollTriggered = false;
  let lastFlip = -Infinity;

  function animateRole(text) {
    window.clearTimeout(typingTimer);
    if (motionPaused || !visible || document.hidden) {
      role.textContent = text;
      return;
    }
    function typeNext() {
      const existing = role.textContent;
      if (existing === text) return;
      if (existing.length && !text.startsWith(existing)) {
        role.textContent = existing.slice(0, -1);
        typingTimer = window.setTimeout(typeNext, 24);
      } else {
        role.textContent = text.slice(0, existing.length + 1);
        typingTimer = window.setTimeout(typeNext, 42);
      }
    }
    typeNext();
  }

  function scheduleFlip() {
    window.clearTimeout(autoTimer);
    if (visible && !document.hidden && !motionPaused) {
      autoTimer = window.setTimeout(() => flip(), 5000);
    }
  }

  function flip() {
    current = 1 - current;
    lastFlip = performance.now();
    showcase.classList.toggle("show-ai", current === 1);
    faces.forEach((face, index) => face.setAttribute("aria-hidden", String(index !== current)));
    position.textContent = `0${current + 1} / 02 · ${labels[current]}`;
    next.setAttribute("aria-label", `Flip to ${labels[1 - current]}`);
    animateRole(roles[current]);
    scheduleFlip();
  }

  next.addEventListener("click", flip);
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    const distance = Math.abs(y - lastScroll);
    lastScroll = y;
    if (!visible || motionPaused || !distance) return;
    scrollDistance += distance;
    if (!scrollTriggered && scrollDistance >= 65 && performance.now() - lastFlip > 800) {
      scrollTriggered = true;
      flip();
    }
    window.clearTimeout(scrollEndTimer);
    scrollEndTimer = window.setTimeout(() => {
      scrollDistance = 0;
      scrollTriggered = false;
    }, 200);
  }, { passive: true });

  function updatePlayback() {
    if (motionPaused || document.hidden || !visible) {
      window.clearTimeout(typingTimer);
      role.textContent = roles[current];
    }
    scheduleFlip();
  }
  document.addEventListener("portfolio-motion-change", updatePlayback);
  document.addEventListener("visibilitychange", updatePlayback);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    }, { threshold: 0.15 });
    observer.observe(showcase);
  }
  scheduleFlip();
}

initializeHeroShowcase();

