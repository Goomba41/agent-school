(() => {
  const root = document.documentElement;
  const STYLES = [
    { id: "classic", name: "Классика" },
    { id: "brutalist", name: "Необрутализм" },
    { id: "soft-brutalist", name: "Мягкий необрутализм" },
  ];
  const THEMES = [
    { id: "paper", name: "Бумага" },
    { id: "sea", name: "Море" },
    { id: "plum", name: "Слива" },
    { id: "terracotta", name: "Терракота" },
    { id: "slate", name: "Графит" },
    { id: "everforest", name: "Everforest" },
    { id: "miasma", name: "Miasma" },
    { id: "nord", name: "Nord" },
    { id: "gruvbox", name: "Gruvbox" },
    { id: "kanagawa", name: "Kanagawa" },
  ];
  const readWindowPrefs = () => {
    try {
      if (window.name && window.name.startsWith("book-prefs:")) {
        return JSON.parse(window.name.slice("book-prefs:".length)) || {};
      }
    } catch (error) {}
    return {};
  };
  const readPref = (key) => {
    try { const value = localStorage.getItem(key); if (value) return value; } catch (error) {}
    try { const value = sessionStorage.getItem(key); if (value) return value; } catch (error) {}
    const prefs = readWindowPrefs();
    if (prefs[key]) return prefs[key];
    try {
      const match = document.cookie.match(new RegExp(`(?:^|; )${key}=([^;]*)`));
      if (match) return decodeURIComponent(match[1]);
    } catch (error) {}
    return null;
  };
  const writePref = (key, value) => {
    try { localStorage.setItem(key, value); } catch (error) {}
    try { sessionStorage.setItem(key, value); } catch (error) {}
    const prefs = readWindowPrefs();
    prefs[key] = value;
    try { window.name = `book-prefs:${JSON.stringify(prefs)}`; } catch (error) {}
    try { document.cookie = `${key}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`; } catch (error) {}
  };
  const decorateHref = (raw, style, theme) => {
    if (!raw || raw.startsWith("#")) return null;
    if (/^(https?:|mailto:|tel:|javascript:|data:)/i.test(raw)) return null;
    if (/\.(?:md|markdown|pdf|png|jpe?g|gif|webp|svg|zip)(?:$|\?|#)/i.test(raw)) return null;
    const hashIndex = raw.indexOf("#");
    const beforeHash = hashIndex === -1 ? raw : raw.slice(0, hashIndex);
    const hash = hashIndex === -1 ? "" : raw.slice(hashIndex);
    const queryIndex = beforeHash.indexOf("?");
    const pathPart = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
    const searchPart = queryIndex === -1 ? "" : beforeHash.slice(queryIndex + 1);
    const params = new URLSearchParams(searchPart);
    params.set("style", style);
    params.set("theme", theme);
    return `${pathPart}?${params.toString()}${hash}`;
  };
  const syncLinks = () => {
    const style = root.dataset.style || "classic";
    const theme = root.dataset.theme || "paper";
    document.querySelectorAll("a[href]").forEach((anchor) => {
      const raw = anchor.getAttribute("href");
      const next = decorateHref(raw, style, theme);
      if (next && next !== raw) anchor.setAttribute("href", next);
    });
  };
  const updateUrl = () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("style", root.dataset.style || "classic");
      url.searchParams.set("theme", root.dataset.theme || "paper");
      window.history.replaceState(null, "", url.href);
    } catch (error) {}
  };

  const picker = document.createElement("div");
  picker.className = "prefs";
  picker.innerHTML = `
    <div class="prefs-panel" id="prefs-panel" role="dialog" aria-label="Оформление" hidden>
      <div class="prefs-panel-head">
        <span class="prefs-panel-title">Оформление</span>
        <button class="prefs-close" type="button" aria-label="Закрыть настройки оформления">×</button>
      </div>
      <div class="picker-group">
        <div class="theme-picker-head"><span class="theme-picker-label">Тема</span><span class="style-name"></span></div>
        <div class="style-options" role="group" aria-label="Тема оформления"></div>
      </div>
      <div class="picker-group">
        <div class="theme-picker-head"><span class="theme-picker-label">Схема</span><span class="theme-name"></span></div>
        <div class="theme-swatches" role="group" aria-label="Цветовая схема"></div>
      </div>
    </div>
    <button class="prefs-toggle" type="button" aria-expanded="false" aria-controls="prefs-panel" aria-label="Настройки оформления">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.2a2.3 2.3 0 0 0 1.8-3.7 2.3 2.3 0 0 1 1.8-3.7H19a2 2 0 0 0 2-2 9 9 0 0 0-9-8.6Z"></path><circle cx="7.8" cy="11.2" r="1.1"></circle><circle cx="10.6" cy="7.4" r="1.1"></circle><circle cx="15" cy="8" r="1.1"></circle></svg>
      <span>Оформление</span>
    </button>
  `;
  document.body.appendChild(picker);
  const panel = picker.querySelector(".prefs-panel");
  const toggle = picker.querySelector(".prefs-toggle");
  const closeBtn = picker.querySelector(".prefs-close");
  const styleOptions = picker.querySelector(".style-options");
  const swatches = picker.querySelector(".theme-swatches");
  const styleName = picker.querySelector(".style-name");
  const themeName = picker.querySelector(".theme-name");
  const styleIds = STYLES.map((s) => s.id);
  const themeIds = THEMES.map((t) => t.id);
  const currentStyle = () => (styleIds.includes(root.dataset.style) ? root.dataset.style : "classic");
  const currentTheme = () => (themeIds.includes(root.dataset.theme) ? root.dataset.theme : "paper");

  const applyStyle = (id, persist) => {
    const style = STYLES.find((s) => s.id === id) || STYLES[0];
    root.dataset.style = style.id;
    styleName.textContent = style.name;
    styleOptions.querySelectorAll(".style-option").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.styleId === style.id));
    });
    if (persist) { writePref("book-style", style.id); syncLinks(); updateUrl(); }
  };
  const applyTheme = (id, persist) => {
    const theme = THEMES.find((t) => t.id === id) || THEMES[0];
    root.dataset.theme = theme.id;
    themeName.textContent = theme.name;
    swatches.querySelectorAll(".theme-swatch").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.themeId === theme.id));
    });
    if (persist) { writePref("book-theme", theme.id); syncLinks(); updateUrl(); }
  };
  STYLES.forEach((style) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "style-option";
    button.dataset.styleId = style.id;
    button.textContent = style.name;
    button.addEventListener("click", () => applyStyle(style.id, true));
    styleOptions.appendChild(button);
  });
  THEMES.forEach((theme) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "theme-swatch";
    button.dataset.themeId = theme.id;
    button.title = theme.name;
    button.setAttribute("aria-label", `Цветовая схема «${theme.name}»`);
    button.addEventListener("click", () => applyTheme(theme.id, true));
    swatches.appendChild(button);
  });
  applyStyle(currentStyle(), true);
  applyTheme(currentTheme(), true);

  const setOpen = (open) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => setOpen(panel.hidden));
  closeBtn.addEventListener("click", () => { setOpen(false); toggle.focus(); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) { setOpen(false); toggle.focus(); }
  });
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Node)) return;
    if (!panel.hidden && !picker.contains(event.target)) setOpen(false);
  });
  document.addEventListener("click", (event) => {
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!anchor) return;
    const next = decorateHref(anchor.getAttribute("href"), root.dataset.style || "classic", root.dataset.theme || "paper");
    if (next) anchor.setAttribute("href", next);
  }, true);
})();
