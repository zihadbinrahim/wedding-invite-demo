(function () {
  const baseConfig = { ...(window.WEDDING_CONFIG || {}) };
  const params = new URLSearchParams(window.location.search);
  const isAdminPreview = params.get("adminPreview") === "1";

  let countdownTimer = null;
  let lastSecond = null;

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value || "";
  }

  function applyTheme(theme) {
    baseConfig.theme = theme;
    document.body.setAttribute("data-theme", theme);
  }

  function renderEvents(events) {
    const grid = document.getElementById("eventsGrid");
    if (!grid) return;
    grid.innerHTML = "";
    (events || []).forEach((ev, idx) => {
      const card = document.createElement("div");
      card.className = "event-item";
      card.style.setProperty("--item-index", String(idx));

      const titleEl = document.createElement("h3");
      titleEl.textContent = ev.title || "";

      const timeEl = document.createElement("p");
      timeEl.className = "event-meta";
      timeEl.textContent = [ev.date, ev.time].filter(Boolean).join(" • ");

      const locEl = document.createElement("p");
      locEl.className = "event-meta";
      locEl.textContent = ev.location || "";

      card.appendChild(titleEl);
      card.appendChild(timeEl);
      card.appendChild(locEl);
      grid.appendChild(card);
    });
  }

  function triggerTick(el) {
    if (!el) return;
    el.classList.remove("tick");
    void el.offsetWidth;
    el.classList.add("tick");
  }

  function startCountdown(isoDate) {
    if (countdownTimer) clearInterval(countdownTimer);
    const target = new Date(isoDate).getTime();

    function update() {
      const now = Date.now();
      const diff = Number.isFinite(target) ? Math.max(0, target - now) : 0;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setText("cdDays", String(days).padStart(2, "0"));
      setText("cdHours", String(hours).padStart(2, "0"));
      setText("cdMinutes", String(minutes).padStart(2, "0"));

      const secStr = String(seconds).padStart(2, "0");
      const secEl = document.getElementById("cdSeconds");
      if (secEl) {
        secEl.textContent = secStr;
        if (lastSecond !== null && lastSecond !== secStr) {
          triggerTick(secEl);
        }
        lastSecond = secStr;
      }
    }

    update();
    countdownTimer = setInterval(update, 1000);
  }

  function updatePhoto(imgId, fallbackId, src, name) {
    const img = document.getElementById(imgId);
    const fallback = document.getElementById(fallbackId);
    if (!img || !fallback) return;

    const initial = (name || "?").trim().charAt(0);
    fallback.textContent = initial;

    if (src) {
      img.src = src;
      img.hidden = false;
      fallback.hidden = true;
    } else {
      img.removeAttribute("src");
      img.hidden = true;
      fallback.hidden = false;
    }
  }

  function render() {
    applyTheme(baseConfig.theme || "royal");
    document.title = `${baseConfig.groomName || ""} & ${baseConfig.brideName || ""} - Wedding Invitation`;

    setText("coverTagline", baseConfig.tagline);
    setText("coverGroomName", baseConfig.groomName);
    setText("coverBrideName", baseConfig.brideName);
    setText("coverDate", baseConfig.displayDate);

    setText("tagline", baseConfig.tagline);
    setText("groomName", baseConfig.groomName);
    setText("brideName", baseConfig.brideName);
    updatePhoto("groomPhotoImg", "groomPhotoFallback", baseConfig.groomPhoto, baseConfig.groomName);
    updatePhoto("bridePhotoImg", "bridePhotoFallback", baseConfig.bridePhoto, baseConfig.brideName);
    setText("inviteMessage", baseConfig.inviteMessage);
    setText("displayDate", baseConfig.displayDate);
    setText("displayDayTime", baseConfig.displayDayTime);
    setText("venueName", baseConfig.venueName);
    setText("venueAddress", baseConfig.venueAddress);

    const mapBtn = document.getElementById("mapBtn");
    if (mapBtn) mapBtn.href = baseConfig.mapUrl || "#";

    const rsvpBtn = document.getElementById("rsvpBtn");
    if (rsvpBtn) {
      const phone = (baseConfig.whatsappNumber || "").replace(/[^0-9]/g, "");
      const text = encodeURIComponent(baseConfig.rsvpMessage || "আমি আসব!");
      rsvpBtn.href = `https://wa.me/${phone}?text=${text}`;
    }

    renderEvents(baseConfig.events);
    if (baseConfig.weddingDateISO) {
      startCountdown(baseConfig.weddingDateISO);
    }
  }

  // অ্যাম্বিয়েন্ট পার্টিকেল ও সেলিব্রেশন বার্স্ট
  const particleSystem = (function initParticles() {
    const canvas = document.getElementById("particleCanvas");
    if (!canvas) return { burst: () => {} };
    const ctx = canvas.getContext("2d");
    if (!ctx) return { burst: () => {} };

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return { burst: () => {} };

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener("resize", () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    function getThemeColors() {
      const theme = document.body.getAttribute("data-theme") || "royal";
      if (theme === "floral") return ["rgba(201,100,115,0.45)", "rgba(235,160,170,0.45)", "rgba(244,205,212,0.5)"];
      if (theme === "minimal") return ["rgba(26,26,26,0.16)", "rgba(120,120,120,0.2)"];
      return ["rgba(212,175,55,0.5)", "rgba(245,217,126,0.4)", "rgba(255,244,210,0.35)"];
    }

    function createAmbientParticle(randomY) {
      const colors = getThemeColors();
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 10,
        r: 1.5 + Math.random() * 2.8,
        vy: -(0.22 + Math.random() * 0.45),
        vx: (Math.random() - 0.5) * 0.35,
        alpha: 0.3 + Math.random() * 0.55,
        color: colors[Math.floor(Math.random() * colors.length)],
        wobble: Math.random() * Math.PI * 2,
        isBurst: false
      };
    }

    const ambientCount = Math.min(34, Math.max(16, Math.floor(width / 38)));
    const particles = Array.from({ length: ambientCount }, () => createAmbientParticle(true));
    const bursts = [];

    function burst(cx, cy) {
      const colors = getThemeColors();
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.25;
        const speed = 2.2 + Math.random() * 4.8;
        bursts.push({
          x: cx,
          y: cy,
          r: 2 + Math.random() * 3.2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          life: 1,
          decay: 0.014 + Math.random() * 0.012,
          color: colors[Math.floor(Math.random() * colors.length)],
          isBurst: true
        });
      }
    }

    function loop() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.wobble += 0.02;
        p.x += p.vx + Math.sin(p.wobble) * 0.25;
        p.y += p.vy;

        if (p.y < -12 || p.x < -12 || p.x > width + 12) {
          particles[i] = createAmbientParticle(false);
          continue;
        }

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.06;
        b.life -= b.decay;

        if (b.life <= 0) {
          bursts.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
    return { burst };
  })();

  // ওয়েলকাম কভার ও কার্ড রিভিল
  function revealCard(withBurst, originX, originY) {
    const cover = document.getElementById("welcomeCover");
    document.body.classList.remove("cover-active");
    if (cover && !cover.hidden) {
      cover.classList.add("is-closing");
      setTimeout(() => {
        cover.hidden = true;
      }, 750);
    }
    if (withBurst) {
      particleSystem.burst(originX ?? window.innerWidth / 2, originY ?? window.innerHeight / 2);
    }
    requestAnimationFrame(() => {
      document.body.classList.add("is-revealed");
    });
  }

  function setupCover() {
    const cover = document.getElementById("welcomeCover");
    const openBtn = document.getElementById("openInviteBtn");
    const useCover = baseConfig.enableWelcomeCover !== false && !isAdminPreview;

    if (useCover && cover && openBtn) {
      cover.hidden = false;
      document.body.classList.add("cover-active");
      openBtn.addEventListener("click", (e) => {
        const rect = openBtn.getBoundingClientRect();
        revealCard(true, rect.left + rect.width / 2, rect.top + rect.height / 2);
      });
    } else {
      if (cover) cover.hidden = true;
      requestAnimationFrame(() => {
        document.body.classList.add("is-revealed");
      });
    }
  }

  // অ্যাডমিন পেজের লাইভ প্রিভিউর জন্য
  if (isAdminPreview) {
    window.addEventListener("message", (event) => {
      if (event.data && event.data.type === "WEDDING_PREVIEW_UPDATE" && event.data.config) {
        Object.assign(baseConfig, event.data.config);
        render();
      }
    });
  }

  render();
  setupCover();
})();
