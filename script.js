(function () {
  const baseConfig = { ...(window.WEDDING_CONFIG || {}) };
  const params = new URLSearchParams(window.location.search);

  // URL প্যারামিটার থেকে ডেটা থাকলে তা অগ্রাধিকার পাবে (সহজে শেয়ার করার জন্য)
  const overrideKeys = [
    "theme",
    "groomName",
    "brideName",
    "tagline",
    "inviteMessage",
    "displayDate",
    "displayDayTime",
    "weddingDateISO",
    "venueName",
    "venueAddress",
    "mapUrl",
    "whatsappNumber"
  ];
  overrideKeys.forEach((key) => {
    if (params.get(key)) baseConfig[key] = params.get(key);
  });

  // ?preview=0 দিলে উপরের এডিট/থিম বার লুকানো থাকবে (বন্ধুদের পাঠানোর সময়)
  if (params.get("preview") === "0") {
    const bar = document.getElementById("previewBar");
    if (bar) bar.style.display = "none";
  }

  let countdownTimer = null;

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value || "";
  }

  function applyTheme(theme) {
    baseConfig.theme = theme;
    document.body.setAttribute("data-theme", theme);
    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.setTheme === theme);
    });
  }

  function renderEvents(events) {
    const grid = document.getElementById("eventsGrid");
    if (!grid) return;
    grid.innerHTML = "";
    (events || []).forEach((ev) => {
      const card = document.createElement("div");
      card.className = "event-item";
      card.innerHTML = `
        <h3>${ev.title || ""}</h3>
        <p class="event-meta">${ev.date || ""} • ${ev.time || ""}</p>
        <p class="event-meta">${ev.location || ""}</p>
      `;
      grid.appendChild(card);
    });
  }

  function startCountdown(isoDate) {
    if (countdownTimer) clearInterval(countdownTimer);
    const target = new Date(isoDate).getTime();

    function update() {
      const now = Date.now();
      const diff = Math.max(0, target - now);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setText("cdDays", String(days).padStart(2, "0"));
      setText("cdHours", String(hours).padStart(2, "0"));
      setText("cdMinutes", String(minutes).padStart(2, "0"));
      setText("cdSeconds", String(seconds).padStart(2, "0"));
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
    document.title = `${baseConfig.groomName} & ${baseConfig.brideName} - Wedding Invitation`;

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

  // থিম সুইচার
  document.querySelectorAll("[data-set-theme]").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.setTheme));
  });

  // এডিটর মডাল
  const modal = document.getElementById("editorModal");
  const form = document.getElementById("editorForm");
  const openBtn = document.getElementById("openEditorBtn");
  const closeBtn = document.getElementById("closeEditorBtn");
  const copyBtn = document.getElementById("copyShareLinkBtn");
  const groomPhotoFile = document.getElementById("groomPhotoFile");
  const bridePhotoFile = document.getElementById("bridePhotoFile");

  function bindPhotoUpload(inputEl, configKey) {
    inputEl?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        baseConfig[configKey] = String(reader.result || "");
        render();
      };
      reader.readAsDataURL(file);
    });
  }

  bindPhotoUpload(groomPhotoFile, "groomPhoto");
  bindPhotoUpload(bridePhotoFile, "bridePhoto");

  openBtn?.addEventListener("click", () => {
    overrideKeys.forEach((key) => {
      const input = form.elements[key];
      if (input) input.value = baseConfig[key] || "";
    });
    modal.hidden = false;
  });

  closeBtn?.addEventListener("click", () => {
    modal.hidden = true;
  });

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    overrideKeys.forEach((key) => {
      const input = form.elements[key];
      if (input && input.value.trim()) {
        baseConfig[key] = input.value.trim();
      }
    });
    render();
    modal.hidden = true;
  });

  copyBtn?.addEventListener("click", async () => {
    const shareParams = new URLSearchParams();
    overrideKeys.forEach((key) => {
      const input = form.elements[key];
      const val = input ? input.value.trim() : baseConfig[key];
      if (val) shareParams.set(key, val);
    });
    shareParams.set("theme", baseConfig.theme || "royal");
    shareParams.set("preview", "0");

    const url = `${window.location.origin}${window.location.pathname}?${shareParams.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      copyBtn.textContent = "কপি হয়েছে!";
      setTimeout(() => (copyBtn.textContent = "শেয়ার লিংক কপি করুন"), 2000);
    } catch {
      window.prompt("এই লিংকটি কপি করুন:", url);
    }
  });

  render();
})();
