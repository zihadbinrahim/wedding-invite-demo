(function () {
  const SESSION_KEY = "wedding_admin_unlocked_v1";
  const DEFAULT_PIN_HASH = "5313e5bf17148de844ff74be3663d47c6e361ca469b30a36337701233c89a15e"; // "2027"

  const initialConfig = JSON.parse(JSON.stringify(window.WEDDING_CONFIG || {}));
  if (!Array.isArray(initialConfig.events)) initialConfig.events = [];

  const state = {
    ...initialConfig,
    enableWelcomeCover: initialConfig.enableWelcomeCover !== false
  };
  const previewPhotoOverrides = {};

  // file:// এবং https:// উভয় জায়গায় কাজ করার জন্য SHA-256 হেল্পার
  function sha256Fallback(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const maxWord = Math.pow(2, 32);
    const words = [];
    const bytes = new TextEncoder().encode(ascii);
    const bitLength = bytes.length * 8;

    const hash = (sha256Fallback.h = sha256Fallback.h || []);
    const k = (sha256Fallback.k = sha256Fallback.k || []);
    let primeCounter = k.length;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    const padded = Array.from(bytes);
    padded.push(0x80);
    while ((padded.length % 64) !== 56) padded.push(0);
    for (let i = 0; i < padded.length; i++) {
      words[i >> 2] |= padded[i] << (((3 - i) % 4) * 8);
    }
    words[words.length] = Math.floor(bitLength / maxWord);
    words[words.length] = bitLength | 0;

    const H = hash.slice(0, 8);
    for (let j = 0; j < words.length; j += 16) {
      const w = words.slice(j, j + 16);
      const oldH = H.slice(0);
      for (let i = 0; i < 64; i++) {
        if (i >= 16) {
          const w15 = w[i - 15];
          const w2 = w[i - 2];
          const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
          const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        const a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
        const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + k[i] + w[i]) | 0;
        const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) | 0;
        H.unshift((temp1 + temp2) | 0);
        H.pop();
        H[4] = (H[4] + temp1) | 0;
      }
      for (let i = 0; i < 8; i++) H[i] = (H[i] + oldH[i]) | 0;
    }

    return H.map((val) => (val >>> 0).toString(16).padStart(8, "0")).join("");
  }

  async function sha256Hex(text) {
    if (window.crypto && window.crypto.subtle) {
      const data = new TextEncoder().encode(text);
      const digest = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    return sha256Fallback(text);
  }

  const lockScreen = document.getElementById("lockScreen");
  const workspace = document.getElementById("adminWorkspace");
  const unlockForm = document.getElementById("unlockForm");
  const pinInput = document.getElementById("pinInput");
  const lockError = document.getElementById("lockError");
  const lockBtn = document.getElementById("lockBtn");

  const adminForm = document.getElementById("adminForm");
  const themePills = document.getElementById("themePills");
  const coverToggle = document.getElementById("enableWelcomeCover");
  const eventsList = document.getElementById("eventsList");
  const addEventBtn = document.getElementById("addEventBtn");
  const previewFrame = document.getElementById("previewFrame");
  const downloadBtn = document.getElementById("downloadConfigBtn");
  const copyBtn = document.getElementById("copyConfigBtn");
  const saveStatus = document.getElementById("saveStatus");
  const newPinInput = document.getElementById("newPinInput");

  const textFields = [
    "groomName",
    "brideName",
    "groomPhoto",
    "bridePhoto",
    "tagline",
    "inviteMessage",
    "displayDate",
    "displayDayTime",
    "weddingDateISO",
    "venueName",
    "venueAddress",
    "mapUrl",
    "whatsappNumber",
    "rsvpMessage"
  ];

  async function verifyPin(enteredPin) {
    if (initialConfig.adminPin && enteredPin === String(initialConfig.adminPin)) {
      return true;
    }
    const targetHash = initialConfig.adminPinHash || DEFAULT_PIN_HASH;
    const enteredHash = await sha256Hex(enteredPin);
    return enteredHash === targetHash;
  }

  function showWorkspace() {
    lockScreen.hidden = true;
    workspace.hidden = false;
    populateForm();
    pushPreview();
  }

  function showLockScreen() {
    sessionStorage.removeItem(SESSION_KEY);
    workspace.hidden = true;
    lockScreen.hidden = false;
    pinInput.value = "";
    lockError.hidden = true;
  }

  unlockForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await verifyPin(pinInput.value.trim());
    if (ok) {
      sessionStorage.setItem(SESSION_KEY, "1");
      lockError.hidden = true;
      showWorkspace();
    } else {
      lockError.hidden = false;
      pinInput.select();
    }
  });

  lockBtn?.addEventListener("click", showLockScreen);

  function updateThemeButtons() {
    const active = state.theme || "royal";
    themePills?.querySelectorAll("[data-theme]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === active);
    });
  }

  function getPreviewConfig() {
    return {
      ...state,
      groomPhoto: previewPhotoOverrides.groomPhoto || state.groomPhoto,
      bridePhoto: previewPhotoOverrides.bridePhoto || state.bridePhoto
    };
  }

  function pushPreview() {
    if (!previewFrame || !previewFrame.contentWindow) return;
    previewFrame.contentWindow.postMessage(
      { type: "WEDDING_PREVIEW_UPDATE", config: getPreviewConfig() },
      "*"
    );
  }

  function renderEventsEditor() {
    if (!eventsList) return;
    eventsList.innerHTML = "";

    state.events.forEach((ev, index) => {
      const card = document.createElement("div");
      card.className = "event-row-card";

      const top = document.createElement("div");
      top.className = "event-row-top";

      const badge = document.createElement("strong");
      badge.textContent = `অনুষ্ঠান #${index + 1}`;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn btn-sm btn-danger";
      removeBtn.textContent = "মুছুন";
      removeBtn.addEventListener("click", () => {
        state.events.splice(index, 1);
        renderEventsEditor();
        pushPreview();
      });

      top.appendChild(badge);
      top.appendChild(removeBtn);
      card.appendChild(top);

      const fields = [
        { key: "title", label: "অনুষ্ঠানের নাম" },
        { key: "date", label: "তারিখ" },
        { key: "time", label: "সময়" },
        { key: "location", label: "স্থান" }
      ];

      const row = document.createElement("div");
      row.className = "form-row";

      fields.forEach(({ key, label }) => {
        const lbl = document.createElement("label");
        lbl.textContent = label;
        const input = document.createElement("input");
        input.type = "text";
        input.value = ev[key] || "";
        input.addEventListener("input", () => {
          state.events[index][key] = input.value;
          pushPreview();
        });
        lbl.appendChild(input);
        row.appendChild(lbl);
      });

      card.appendChild(row);
      eventsList.appendChild(card);
    });
  }

  function populateForm() {
    textFields.forEach((name) => {
      const el = adminForm?.elements[name];
      if (el) el.value = state[name] || "";
    });
    if (coverToggle) coverToggle.checked = state.enableWelcomeCover !== false;
    updateThemeButtons();
    renderEventsEditor();
  }

  themePills?.querySelectorAll("[data-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.theme = btn.dataset.theme;
      updateThemeButtons();
      pushPreview();
    });
  });

  coverToggle?.addEventListener("change", () => {
    state.enableWelcomeCover = coverToggle.checked;
  });

  textFields.forEach((name) => {
    const el = adminForm?.elements[name];
    el?.addEventListener("input", () => {
      state[name] = el.value;
      if (name === "groomPhoto") delete previewPhotoOverrides.groomPhoto;
      if (name === "bridePhoto") delete previewPhotoOverrides.bridePhoto;
      pushPreview();
    });
  });

  function bindUploadPreview(inputId, key) {
    const el = document.getElementById(inputId);
    el?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        previewPhotoOverrides[key] = String(reader.result || "");
        pushPreview();
        if (saveStatus) {
          saveStatus.textContent =
            `প্রিভিউ আপডেট হয়েছে। স্থায়ীভাবে হোস্ট করতে '${file.name}' ছবিটি প্রজেক্ট ফোল্ডারে রেখে উপরের বক্সে নামটি দিন।`;
        }
      };
      reader.readAsDataURL(file);
    });
  }

  bindUploadPreview("groomPhotoUpload", "groomPhoto");
  bindUploadPreview("bridePhotoUpload", "bridePhoto");

  addEventBtn?.addEventListener("click", () => {
    state.events.push({ title: "", date: "", time: "", location: "" });
    renderEventsEditor();
    pushPreview();
  });

  previewFrame?.addEventListener("load", pushPreview);

  async function buildConfigText() {
    let pinHash = state.adminPinHash || DEFAULT_PIN_HASH;
    const newPin = newPinInput?.value.trim();
    if (newPin) {
      pinHash = await sha256Hex(newPin);
    }

    const exportObj = {
      theme: state.theme || "royal",
      enableWelcomeCover: state.enableWelcomeCover !== false,
      adminPinHash: pinHash,
      groomName: state.groomName || "",
      brideName: state.brideName || "",
      groomPhoto: state.groomPhoto || "",
      bridePhoto: state.bridePhoto || "",
      tagline: state.tagline || "",
      inviteMessage: state.inviteMessage || "",
      weddingDateISO: state.weddingDateISO || "",
      displayDate: state.displayDate || "",
      displayDayTime: state.displayDayTime || "",
      venueName: state.venueName || "",
      venueAddress: state.venueAddress || "",
      mapUrl: state.mapUrl || "",
      events: state.events || [],
      whatsappNumber: state.whatsappNumber || "",
      rsvpMessage: state.rsvpMessage || ""
    };

    return `// ============================================================\n// বিয়ের কার্ডের তথ্য এখানে পরিবর্তন করুন (Edit your details here)\n// ============================================================\nwindow.WEDDING_CONFIG = ${JSON.stringify(exportObj, null, 2)};\n`;
  }

  downloadBtn?.addEventListener("click", async () => {
    const content = await buildConfigText();
    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "config.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    if (saveStatus) {
      saveStatus.textContent = "নতুন config.js ডাউনলোড হয়েছে! ফোল্ডারের পুরোনো config.js ফাইলটি এটি দিয়ে রিপ্লেস করুন।";
    }
  });

  copyBtn?.addEventListener("click", async () => {
    const content = await buildConfigText();
    try {
      await navigator.clipboard.writeText(content);
      if (saveStatus) {
        saveStatus.textContent = "config.js কোড কপি হয়েছে! এখন config.js ফাইলে পেস্ট করে সেভ করুন।";
      }
    } catch {
      window.prompt("নিচের config.js কোডটি কপি করুন:", content);
    }
  });

  if (sessionStorage.getItem(SESSION_KEY) === "1") {
    showWorkspace();
  }
})();
