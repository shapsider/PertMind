(function () {
  const header = document.querySelector(".site-header");
  const hero = document.getElementById("hero");
  const canvas = document.getElementById("hero-canvas");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sectionLinks = Array.from(document.querySelectorAll(".section-link[data-section]"));

  function updateHeaderState() {
    if (!header) {
      return;
    }
    header.classList.toggle("scrolled", window.scrollY > 24);
  }

  function focusTarget(target) {
    if (!target) {
      return;
    }
    const hadTabIndex = target.hasAttribute("tabindex");
    if (!hadTabIndex) {
      target.setAttribute("tabindex", "-1");
    }
    target.focus({ preventScroll: true });
    if (!hadTabIndex) {
      target.addEventListener(
        "blur",
        function handleBlur() {
          target.removeAttribute("tabindex");
          target.removeEventListener("blur", handleBlur);
        },
        { once: true }
      );
    }
  }

  function bindSmoothAnchors() {
    const links = document.querySelectorAll('a[href^="#"]');
    links.forEach((link) => {
      link.addEventListener("click", (event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }

        const hash = link.getAttribute("href");
        if (!hash || hash === "#") {
          return;
        }

        const target = document.querySelector(hash);
        if (!target) {
          return;
        }

        event.preventDefault();
        const behavior = prefersReducedMotion.matches ? "auto" : "smooth";
        target.scrollIntoView({ behavior, block: "start" });
        window.history.pushState(null, "", hash);
        if (behavior === "smooth") {
          window.setTimeout(() => focusTarget(target), 360);
        } else {
          focusTarget(target);
        }
      });
    });
  }

  function bindActiveNavigation() {
    if (!sectionLinks.length || typeof window.IntersectionObserver !== "function") {
      return;
    }

    const sectionIds = sectionLinks.map((link) => link.dataset.section).filter(Boolean);
    const sectionMap = new Map(
      sectionIds
        .map((sectionId) => [sectionId, document.getElementById(sectionId)])
        .filter((entry) => entry[1])
    );
    const visibleSections = new Set();

    function setActiveSection(activeId) {
      sectionLinks.forEach((link) => {
        const isActive = link.dataset.section === activeId;
        link.classList.toggle("is-active", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    function updateActiveSection() {
      const orderedIds = sectionIds.filter((sectionId) => visibleSections.has(sectionId));
      if (orderedIds.length) {
        setActiveSection(orderedIds[orderedIds.length - 1]);
        return;
      }

      const scrollY = window.scrollY;
      const firstSection = sectionMap.get(sectionIds[0]);
      if (firstSection && scrollY < firstSection.offsetTop - 120) {
        setActiveSection(sectionIds[0]);
        return;
      }

      setActiveSection(sectionIds[sectionIds.length - 1]);
    }

    const observer = new window.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSections.add(entry.target.id);
          } else {
            visibleSections.delete(entry.target.id);
          }
        });
        updateActiveSection();
      },
      {
        rootMargin: "-24% 0px -58% 0px",
        threshold: [0, 0.2, 0.5]
      }
    );

    sectionMap.forEach((section) => observer.observe(section));
    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
  }

  function initHeroField() {
    if (!canvas || !hero) {
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles = [];
    let frameId = 0;
    let running = false;

    function particleCount() {
      const area = width * height;
      const estimated = Math.floor(area / 26000);
      return Math.max(16, Math.min(estimated, 52));
    }

    function createParticles() {
      const count = particleCount();
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 2 + Math.random() * 9,
        vx: (Math.random() - 0.5) * 0.12,
        vy: (Math.random() - 0.5) * 0.12,
        glow: 0.1 + Math.random() * 0.24
      }));
    }

    function resize() {
      const rect = hero.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      createParticles();
      drawFrame(false);
    }

    function drawBackground() {
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, "rgba(8, 10, 15, 0.0)");
      gradient.addColorStop(0.5, "rgba(15, 17, 23, 0.16)");
      gradient.addColorStop(1, "rgba(12, 14, 19, 0.12)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
    }

    function drawParticle(particle) {
      const radial = context.createRadialGradient(
        particle.x,
        particle.y,
        0,
        particle.x,
        particle.y,
        particle.radius * 3.2
      );
      radial.addColorStop(0, "rgba(255, 255, 255, 0.26)");
      radial.addColorStop(0.45, "rgba(116, 215, 255, 0.16)");
      radial.addColorStop(1, "rgba(114, 102, 255, 0)");
      context.fillStyle = radial;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius * 3.2, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = "rgba(244, 247, 255, 0.32)";
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fill();
    }

    function drawLinks() {
      for (let i = 0; i < particles.length; i += 1) {
        for (let j = i + 1; j < particles.length; j += 1) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 160) {
            continue;
          }
          const alpha = (1 - distance / 160) * 0.11;
          context.strokeStyle = "rgba(130, 180, 255, " + alpha.toFixed(3) + ")";
          context.lineWidth = 0.7;
          context.beginPath();
          context.moveTo(a.x, a.y);
          context.lineTo(b.x, b.y);
          context.stroke();
        }
      }
    }

    function stepParticles() {
      particles.forEach((particle) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        if (particle.x < -20) particle.x = width + 20;
        if (particle.x > width + 20) particle.x = -20;
        if (particle.y < -20) particle.y = height + 20;
        if (particle.y > height + 20) particle.y = -20;
      });
    }

    function drawFrame(advance) {
      context.clearRect(0, 0, width, height);
      drawBackground();
      if (advance) {
        stepParticles();
      }
      drawLinks();
      particles.forEach(drawParticle);
    }

    function loop() {
      if (!running) {
        return;
      }
      drawFrame(true);
      frameId = window.requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    }

    function start() {
      if (prefersReducedMotion.matches || document.hidden) {
        stop();
        drawFrame(false);
        return;
      }
      if (running) {
        return;
      }
      running = true;
      loop();
    }

    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    });

    if (typeof prefersReducedMotion.addEventListener === "function") {
      prefersReducedMotion.addEventListener("change", () => {
        resize();
        start();
      });
    } else if (typeof prefersReducedMotion.addListener === "function") {
      prefersReducedMotion.addListener(() => {
        resize();
        start();
      });
    }

    resize();
    start();
  }

  updateHeaderState();
  bindSmoothAnchors();
  bindActiveNavigation();
  initHeroField();
  window.addEventListener("scroll", updateHeaderState, { passive: true });
})();
