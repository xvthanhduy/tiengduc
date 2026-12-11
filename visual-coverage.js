/* SIERRA Visual Coverage: fills image slots inside the same-origin site frame. */
(() => {
  "use strict";

  const frame = document.getElementById("website");
  if (!frame) return;

  const FUNCTION_URL = "https://gzfomoeyeqaeaubwmbmd.supabase.co/functions/v1/sierra-visual";
  const PUBLIC_KEY = "sb_publishable_AzL6ANRZT1oj-tJAN81hIQ_2ZXanCIc";
  const inFlight = new Map();
  const generated = new Map();
  const MAX_WORD_LENGTH = 80;

  function normalize(value) {
    return String(value || "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, MAX_WORD_LENGTH);
  }

  function findWord(img) {
    const direct = normalize(img.getAttribute("data-word") || img.getAttribute("alt") || img.getAttribute("title"));
    if (direct) return direct;
    const host = img.closest("[data-word], [data-vocabulary], .answer-option, .quiz-option, .option-card, .answer-card, [role=option], button, label") || img.parentElement?.closest("div");
    if (!host) return "";
    const tagged = normalize(host.getAttribute("data-word") || host.getAttribute("data-vocabulary"));
    if (tagged) return tagged;
    const text = normalize(host.innerText || host.textContent);
    if (!text || text.length > MAX_WORD_LENGTH) return "";
    return text.split(/[\n·|:–—]/)[0].trim();
  }

  function findMeaning(img) {
    const host = img.closest("[data-meaning], [data-vietnamese-meaning], .answer-option, .quiz-option, .option-card, .answer-card, [role=option], button, label") || img.parentElement?.closest("div");
    const explicit = normalize(img.getAttribute("data-vietnamese-meaning") || img.getAttribute("data-meaning") || host?.getAttribute("data-vietnamese-meaning") || host?.getAttribute("data-meaning") || "");
    if (explicit) return explicit;
    const word = findWord(img).toLocaleLowerCase("de-DE");
    const pieces = String(host?.innerText || host?.textContent || "").split(/[\n·|]/).map(normalize).filter(Boolean);
    return pieces.find(piece => piece.toLocaleLowerCase("de-DE") !== word && piece.length <= 160) || "";
  }

  function getAccessToken() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith("sb-") || !key.endsWith("-auth-token")) continue;
        const session = JSON.parse(localStorage.getItem(key) || "null");
        if (session && typeof session.access_token === "string") return session.access_token;
      }
    } catch (_) {}
    return "";
  }

  function localFallback(img, word) {
    const key = normalize(word);
    const label = key.replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[ch]);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" rx="24" fill="#edf5f1"/><circle cx="200" cy="115" r="55" fill="#a9d4be"/><path d="M90 250h220M145 220h110" stroke="#315b4b" stroke-width="14" stroke-linecap="round"/><text x="200" y="282" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" fill="#24463a">${label.slice(0, 32)}</text></svg>`;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    img.dataset.sierraResolvedFor = key;
    mark(img, { type: "sierra_svg", imageUrl: img.src, attribution: "Minh họa SIERRA" });
  }

  function mark(img, asset) {
    img.dataset.sierraVisual = asset.type;
    img.dataset.sierraVisualKey = normalize(img.getAttribute("data-word") || img.alt || img.title || "");
    img.alt = img.alt || img.dataset.sierraVisualKey;
    img.style.objectFit = img.style.objectFit || "contain";
    img.style.backgroundColor = img.style.backgroundColor || "#f3f7f5";
    const holder = img.parentElement;
    if (!holder) return;
    const style = getComputedStyle(holder);
    if (style.position === "static") holder.style.position = "relative";
    const existing = holder.querySelector(":scope > .sierra-visual-badge");
    if (existing) existing.remove();
    const badge = img.ownerDocument.createElement(asset.type === "sourced_photo" && asset.sourceUrl ? "a" : "span");
    badge.className = "sierra-visual-badge";
    badge.textContent = asset.type === "sierra_svg" ? "Minh họa SIERRA" : "Nguồn ↗";
    badge.title = asset.type === "sierra_svg" ? "Minh họa SIERRA" : (asset.attribution || "Mở trang nguồn");
    if (badge.tagName === "A") {
      badge.href = asset.sourceUrl;
      badge.target = "_blank";
      badge.rel = "noopener noreferrer";
    }
    Object.assign(badge.style, {
      position: "absolute", top: "7px", right: "7px", zIndex: "4",
      display: "inline-flex", alignItems: "center", padding: "4px 7px",
      borderRadius: "999px", background: "rgba(15,31,34,.82)", color: "#fff",
      font: "600 11px/1.2 Segoe UI,Arial,sans-serif", textDecoration: "none",
      boxShadow: "0 1px 5px rgba(0,0,0,.25)",
    });
    holder.appendChild(badge);
  }

  async function resolve(img, word, meaning = "") {
    const key = normalize(word);
    if (!key || key.length > MAX_WORD_LENGTH) return;
    if (img.dataset.sierraResolving === key || img.dataset.sierraVisualKey === key) return;
    img.dataset.sierraResolving = key;
    const fallbackTimer = window.setTimeout(() => {
      if (img.isConnected && img.dataset.sierraResolvedFor !== key) localFallback(img, key);
    }, 7000);
    try {
      let asset = generated.get(key);
      if (!asset) {
        let pending = inFlight.get(key);
        if (!pending) {
          pending = fetch(FUNCTION_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json", apikey: PUBLIC_KEY, Authorization: `Bearer ${getAccessToken() || PUBLIC_KEY}` },
            body: JSON.stringify({ word: key, meaning }),
          }).then(async response => {
            if (!response.ok) throw new Error(`Visual service returned ${response.status}`);
            return response.json();
          }).finally(() => inFlight.delete(key));
          inFlight.set(key, pending);
        }
        asset = await pending;
        if (asset && asset.imageUrl) generated.set(key, asset);
      }
      if (!img.isConnected || !asset || !asset.imageUrl) return;
      img.dataset.sierraResolvedFor = key;
      img.src = asset.imageUrl;
      mark(img, asset);
    } catch (error) {
      // Keep a non-empty, local visual fallback if the service is temporarily unavailable.
      if (img.isConnected && img.dataset.sierraResolvedFor !== key) {
        localFallback(img, key);
      }
      console.debug("SIERRA visual fallback:", error instanceof Error ? error.message : "unavailable");
    } finally {
      window.clearTimeout(fallbackTimer);
      if (img.dataset.sierraResolving === key) delete img.dataset.sierraResolving;
    }
  }

  function scan(doc) {
    if (!doc || doc.defaultView?.location.origin !== window.location.origin) return;
    const ensureOptionImages = () => {
      const selectors = ".answer-option, .quiz-option, .option-card, .answer-card, .choice-option, .answer-choice, [role=option], [data-option], button[data-word], button[data-vocabulary]";
      for (const option of doc.querySelectorAll(selectors)) {
        if (option.querySelector("img")) continue;
        const word = normalize(option.getAttribute("data-word") || option.getAttribute("data-vocabulary") || String(option.innerText || option.textContent || "").split(/[\n·|:–—]/)[0]);
        if (!word || option.dataset.sierraSlot === "1") continue;
        option.dataset.sierraSlot = "1";
        const img = doc.createElement("img");
        img.alt = word;
        img.dataset.word = word;
        img.loading = "lazy";
        Object.assign(img.style, { display: "block", width: "100%", maxHeight: "150px", minHeight: "105px", objectFit: "contain", borderRadius: "12px", background: "#f3f7f5", margin: "0 auto 8px" });
        option.insertBefore(img, option.firstChild);
      }
    };
    const visit = () => {
      for (const img of doc.querySelectorAll("img")) {
        const word = findWord(img);
        if (!word) continue;
        const hasValidImage = img.complete && img.naturalWidth > 0 && img.dataset.sierraResolvedFor !== normalize(word);
        const blank = !img.getAttribute("src") || img.getAttribute("src") === "#" || img.getAttribute("src").startsWith("data:image/gif");
        if (!img.dataset.sierraVisual && (blank || img.dataset.sierraFailed === "1" || img.dataset.sierraSearch === "1")) {
          resolve(img, word, findMeaning(img));
        } else if (img.dataset.sierraVisual && img.dataset.sierraResolvedFor !== normalize(word)) {
          resolve(img, word, findMeaning(img));
        } else if (hasValidImage) {
          img.dataset.sierraResolvedFor = normalize(word);
        }
        if (!img.dataset.sierraErrorHooked) {
          img.dataset.sierraErrorHooked = "1";
          img.addEventListener("error", () => {
            img.dataset.sierraFailed = "1";
            resolve(img, findWord(img), findMeaning(img));
          });
        }
      }
    };
    ensureOptionImages();
    visit();
  }

  function connect() {
    try { scan(frame.contentDocument); } catch (_) { /* Only same-origin quiz pages are processed. */ }
  }
  frame.addEventListener("load", connect);
  connect();
  window.setInterval(connect, 1500);
})();

