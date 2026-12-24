(() => {
  const body = document.body;
  const root = document.documentElement;

  /* --- Мобильное меню --------------------------------------------------- */

  const toggle = document.querySelector("[data-menu-toggle]");
  const backdrop = document.querySelector("[data-close-sidebar]");

  const setNav = (open) => {
    body.classList.toggle("nav-open", open);
    if (toggle) toggle.setAttribute("aria-expanded", String(open));
  };

  if (toggle) {
    toggle.addEventListener("click", () => {
      setNav(!body.classList.contains("nav-open"));
    });
  }

  if (backdrop) {
    backdrop.addEventListener("click", () => setNav(false));
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setNav(false);
  });

  /* --- Тема оформления и цветовая схема --------------------------------- */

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
    } catch (error) {
      // повреждённое значение в window.name — игнорируем
    }
    return {};
  };

  const readPref = (key) => {
    try {
      const value = localStorage.getItem(key);
      if (value) return value;
    } catch (error) {
      // localStorage может быть недоступен при открытии file://
    }
    try {
      const value = sessionStorage.getItem(key);
      if (value) return value;
    } catch (error) {
      // sessionStorage тоже может быть недоступен
    }
    const windowPrefs = readWindowPrefs();
    if (windowPrefs[key]) return windowPrefs[key];
    try {
      const match = document.cookie.match(new RegExp(`(?:^|; )${key}=([^;]*)`));
      if (match) return decodeURIComponent(match[1]);
    } catch (error) {
      // cookies могут быть недоступны
    }
    return null;
  };

  const writePref = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      // localStorage может быть недоступен при открытии file://
    }
    try {
      sessionStorage.setItem(key, value);
    } catch (error) {
      // sessionStorage тоже может быть недоступен
    }
    const windowPrefs = readWindowPrefs();
    windowPrefs[key] = value;
    try {
      window.name = `book-prefs:${JSON.stringify(windowPrefs)}`;
    } catch (error) {
      // window.name недоступен — ничего страшного
    }
    try {
      document.cookie = `${key}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
    } catch (error) {
      // cookies могут быть недоступны
    }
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

  const syncLinks = (scope = document) => {
    const style = root.dataset.style || "classic";
    const theme = root.dataset.theme || "paper";
    scope.querySelectorAll("a[href]").forEach((anchor) => {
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
    } catch (error) {
      // history API может быть недоступен при открытии file://
    }
  };

  const styleIds = STYLES.map((style) => style.id);
  const themeIds = THEMES.map((theme) => theme.id);

  const currentStyle = () => {
    const value = root.dataset.style;
    return styleIds.includes(value) ? value : "classic";
  };

  const currentTheme = () => {
    const value = root.dataset.theme;
    return themeIds.includes(value) ? value : "paper";
  };

  const buildControls = (panel) => {
    const styleOptions = panel.querySelector(".style-options");
    const swatches = panel.querySelector(".theme-swatches");
    const styleName = panel.querySelector(".style-name");
    const themeName = panel.querySelector(".theme-name");

    const applyStyle = (id, persist) => {
      const style = STYLES.find((item) => item.id === id) || STYLES[0];
      root.dataset.style = style.id;
      if (styleName) styleName.textContent = style.name;
      styleOptions.querySelectorAll(".style-option").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.styleId === style.id));
      });
      if (persist) {
        writePref("book-style", style.id);
        syncLinks();
        updateUrl();
      }
    };

    const applyTheme = (id, persist) => {
      const theme = THEMES.find((item) => item.id === id) || THEMES[0];
      root.dataset.theme = theme.id;
      if (themeName) themeName.textContent = theme.name;
      swatches.querySelectorAll(".theme-swatch").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.themeId === theme.id));
      });
      if (persist) {
        writePref("book-theme", theme.id);
        syncLinks();
        updateUrl();
      }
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

    return { applyStyle, applyTheme };
  };

  /* --- Плавающая панель оформления (справа снизу) ------------------------ */

  const prefs = document.createElement("div");
  prefs.className = "prefs";
  prefs.innerHTML = `
    <div class="prefs-panel" id="prefs-panel" role="dialog" aria-label="Оформление" hidden>
      <div class="prefs-panel-head">
        <span class="prefs-panel-title">Оформление</span>
        <button class="prefs-close" type="button" aria-label="Закрыть настройки оформления">×</button>
      </div>
      <div class="picker-group">
        <div class="theme-picker-head">
          <span class="theme-picker-label">Тема</span>
          <span class="style-name"></span>
        </div>
        <div class="style-options" role="group" aria-label="Тема оформления"></div>
      </div>
      <div class="picker-group">
        <div class="theme-picker-head">
          <span class="theme-picker-label">Схема</span>
          <span class="theme-name"></span>
        </div>
        <div class="theme-swatches" role="group" aria-label="Цветовая схема"></div>
      </div>
    </div>
    <button class="prefs-toggle" type="button" aria-expanded="false" aria-controls="prefs-panel" aria-label="Настройки оформления">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M12 3a9 9 0 1 0 0 18h1.2a2.3 2.3 0 0 0 1.8-3.7 2.3 2.3 0 0 1 1.8-3.7H19a2 2 0 0 0 2-2 9 9 0 0 0-9-8.6Z"></path>
        <circle cx="7.8" cy="11.2" r="1.1"></circle>
        <circle cx="10.6" cy="7.4" r="1.1"></circle>
        <circle cx="15" cy="8" r="1.1"></circle>
      </svg>
      <span>Оформление</span>
    </button>
  `;
  document.body.appendChild(prefs);

  const prefsPanel = prefs.querySelector(".prefs-panel");
  const prefsToggle = prefs.querySelector(".prefs-toggle");
  const prefsClose = prefs.querySelector(".prefs-close");
  buildControls(prefsPanel);

  const setPrefsOpen = (open) => {
    prefsPanel.hidden = !open;
    prefsToggle.setAttribute("aria-expanded", String(open));
  };

  prefsToggle.addEventListener("click", () => setPrefsOpen(prefsPanel.hidden));
  prefsClose.addEventListener("click", () => {
    setPrefsOpen(false);
    prefsToggle.focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !prefsPanel.hidden) {
      setPrefsOpen(false);
      prefsToggle.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Node)) return;
    if (!prefsPanel.hidden && !prefs.contains(event.target)) setPrefsOpen(false);
  });

  /* --- Адаптивный размер заголовка в шапке ------------------------------- */

  const fitBrand = () => {
    const brandEl = document.querySelector(".sidebar .brand");
    const mark = brandEl ? brandEl.querySelector(".brand-mark") : null;
    const title = brandEl ? brandEl.querySelector(".brand-title") : null;
    const sub = brandEl ? brandEl.querySelector(".brand-sub") : null;
    const box = title ? title.parentElement : null;
    if (!brandEl || !mark || !title || !box) return;

    title.style.fontSize = "";
    if (sub) sub.style.fontSize = "";
    let titleSize = parseFloat(getComputedStyle(title).fontSize);
    let subSize = sub ? parseFloat(getComputedStyle(sub).fontSize) : 0;
    const logoHeight = mark.getBoundingClientRect().height;

    const tooBig = () =>
      title.scrollWidth > box.clientWidth + 0.5 ||
      box.getBoundingClientRect().height > logoHeight + 0.5;

    let guard = 0;
    while (tooBig() && guard < 24 && titleSize > 8) {
      guard += 1;
      titleSize -= 0.5;
      if (sub) subSize = Math.max(8, subSize - 0.3);
      title.style.fontSize = `${titleSize}px`;
      if (sub) sub.style.fontSize = `${subSize}px`;
    }
  };

  fitBrand();
  window.addEventListener("resize", fitBrand);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fitBrand).catch(() => {});
  }

  /* --- Полнотекстовый поиск по учебнику --------------------------------- */

  const sidebar = document.querySelector(".sidebar");
  const nav = sidebar ? sidebar.querySelector("nav") : null;
  const searchIndex = Array.isArray(window.BOOK_SEARCH_INDEX) ? window.BOOK_SEARCH_INDEX : [];
  const searchDocs = new Map();
  searchIndex.forEach((chapter) => {
    (chapter.sections || []).forEach((section) => {
      searchDocs.set(`${chapter.url}#${section.id || "intro"}`, { chapter, section });
    });
  });

  const miniTokenize = (text) => text.split(/[\s\p{P}\p{S}]+/u).filter(Boolean);
  const miniProcessTerm = (term) => term.toLowerCase().replace(/ё/g, "е");

  const miniSearch = (() => {
    if (
      !window.MiniSearch ||
      typeof window.BOOK_SEARCH_MINI !== "string" ||
      !window.BOOK_SEARCH_MINI
    ) {
      return null;
    }
    try {
      return window.MiniSearch.loadJSON(window.BOOK_SEARCH_MINI, {
        idField: "id",
        fields: ["sectionTitle", "chapterTitle", "chapterLabel", "text"],
        storeFields: ["chapterUrl", "chapterLabel", "chapterTitle", "sectionId", "sectionTitle"],
        tokenize: miniTokenize,
        processTerm: miniProcessTerm,
      });
    } catch (error) {
      return null;
    }
  })();

  const normalize = (value) => value.toLowerCase().replace(/ё/g, "е");

  const escapeHtml = (value) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const buildNeedles = (query, terms = []) => {
    const set = new Set();
    const add = (value) => {
      const normalized = normalize(String(value || "")).trim();
      if (normalized.length >= 2) set.add(normalized);
    };
    if (Array.isArray(terms)) terms.forEach(add);
    add(query);
    return Array.from(set);
  };

  const queryTokens = (query) =>
    normalize(String(query || ""))
      .split(/[\s\p{P}\p{S}]+/u)
      .filter((token) => token.length >= 2);

  const isWordChar = (char) => /[\p{L}\p{N}_-]/u.test(char);

  const mergeRanges = (ranges) => {
    const sorted = ranges
      .filter((range) => range.end > range.start)
      .sort((a, b) => a.start - b.start || b.end - a.end);
    const merged = [];
    for (const range of sorted) {
      const last = merged[merged.length - 1];
      if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
      else merged.push({ start: range.start, end: range.end });
    }
    return merged;
  };

  const collectWordRanges = (normalizedText, needles) => {
    const ranges = [];
    for (const needle of needles) {
      let index = normalizedText.indexOf(needle);
      while (index !== -1) {
        let start = index;
        let end = index + needle.length;
        while (start > 0 && isWordChar(normalizedText[start - 1])) start -= 1;
        while (end < normalizedText.length && isWordChar(normalizedText[end])) end += 1;
        ranges.push({ start, end });
        index = normalizedText.indexOf(needle, index + Math.max(1, needle.length));
      }
    }
    return mergeRanges(ranges);
  };

  const collectStrongRanges = (normalizedText, tokens) => {
    const ranges = [];
    for (const token of tokens) {
      let index = normalizedText.indexOf(token);
      while (index !== -1) {
        ranges.push({ start: index, end: index + token.length });
        index = normalizedText.indexOf(token, index + Math.max(1, token.length));
      }
    }
    return mergeRanges(ranges);
  };

  const highlight = (text, query, terms = []) => {
    const normalized = normalize(text);
    const tokens = queryTokens(query);
    const wordNeedles = new Set([...tokens, ...(Array.isArray(terms) ? terms.map(normalize) : [])]);
    const wordRanges = collectWordRanges(
      normalized,
      Array.from(wordNeedles).filter((needle) => needle.length >= 2),
    );
    if (!wordRanges.length) return escapeHtml(text);

    const strongRanges = collectStrongRanges(normalized, tokens);
    let result = "";
    let cursor = 0;

    for (const range of wordRanges) {
      result += escapeHtml(text.slice(cursor, range.start));
      const parts = mergeRanges(
        strongRanges
          .map((strong) => ({
            start: Math.max(range.start, strong.start),
            end: Math.min(range.end, strong.end),
          }))
          .filter((part) => part.end > part.start),
      );
      const word = text.slice(range.start, range.end);

      if (!parts.length) {
        result += `<mark class="search-mark search-mark--strong">${escapeHtml(word)}</mark>`;
      } else if (parts.length === 1 && parts[0].start === range.start && parts[0].end === range.end) {
        result += `<mark class="search-mark search-mark--strong">${escapeHtml(word)}</mark>`;
      } else {
        result += `<mark class="search-mark search-mark--word">`;
        let innerCursor = range.start;
        for (const part of parts) {
          result += escapeHtml(text.slice(innerCursor, part.start));
          result += `<span class="search-mark-part">${escapeHtml(text.slice(part.start, part.end))}</span>`;
          innerCursor = part.end;
        }
        result += `${escapeHtml(text.slice(innerCursor, range.end))}</mark>`;
      }
      cursor = range.end;
    }
    result += escapeHtml(text.slice(cursor));
    return result;
  };

  const findFirstMatch = (text, needles) => {
    const normalized = normalize(text);
    let best = { index: -1, length: 0 };
    for (const needle of needles) {
      const index = normalized.indexOf(needle);
      if (index === -1) continue;
      if (best.index === -1 || index < best.index || (index === best.index && needle.length > best.length)) {
        best = { index, length: needle.length };
      }
    }
    return best;
  };

  if (sidebar && nav) {
    const bookScript = Array.from(document.scripts).find((script) =>
      /assets\/book\.js(?:\?|$)/.test(script.getAttribute("src") || ""),
    );
    const scriptSrc = bookScript ? bookScript.getAttribute("src") : "assets/book.js";
    const bookRoot = scriptSrc.replace(/assets\/book\.js(?:\?.*)?$/, "");

    const search = document.createElement("div");
    search.className = "search";
    search.innerHTML = `
      <label class="search-label" for="book-search">Поиск по учебнику</label>
      <div class="search-field">
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7"></circle>
          <path d="m20 20-3.2-3.2"></path>
        </svg>
        <input class="search-input" id="book-search" type="search" placeholder="Слово или часть слова" autocomplete="off" spellcheck="false" aria-controls="book-search-results" aria-expanded="false">
        <kbd class="search-kbd" aria-hidden="true">/</kbd>
      </div>
      <div class="search-panel" id="book-search-results" role="listbox" aria-label="Результаты поиска" hidden></div>
    `;
    const searchAnchor = sidebar.querySelector(".ref-grid") || nav;
    sidebar.insertBefore(search, searchAnchor);

    const input = search.querySelector(".search-input");
    const panel = search.querySelector(".search-panel");

    let selected = -1;

    const positionPanel = () => {
      const rect = input.getBoundingClientRect();
      panel.style.top = `${Math.round(rect.bottom + 6)}px`;
      if (window.innerWidth > 960) {
        panel.style.left = `${Math.max(12, Math.round(rect.left))}px`;
      } else {
        panel.style.left = "12px";
      }
    };

    const closePanel = () => {
      panel.hidden = true;
      input.setAttribute("aria-expanded", "false");
      selected = -1;
    };

    const openPanel = () => {
      panel.hidden = false;
      input.setAttribute("aria-expanded", "true");
      positionPanel();
    };

    const makeSnippet = (text, query, terms, matchIndex, matchLength) => {
      if (matchIndex === -1 || matchLength <= 0) {
        const short = text.length > 150 ? `${text.slice(0, 150).trimEnd()}…` : text;
        return highlight(short, query, terms);
      }
      let start = Math.max(0, matchIndex - 65);
      let end = Math.min(text.length, matchIndex + matchLength + 85);
      if (start > 0) {
        const space = text.indexOf(" ", start);
        if (space !== -1 && space < matchIndex) start = space + 1;
      }
      if (end < text.length) {
        const space = text.lastIndexOf(" ", end);
        if (space > matchIndex) end = space;
      }
      const piece = `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
      return highlight(piece, query, terms);
    };

    const runSearch = () => {
      const rawQuery = input.value.trim();
      const query = normalize(rawQuery);
      selected = -1;
      if (query.length < 2) {
        if (!rawQuery) {
          closePanel();
          panel.innerHTML = "";
          return;
        }
        panel.innerHTML = '<p class="search-empty">Введите хотя бы два символа.</p>';
        openPanel();
        return;
      }

      const ranked = [];
      const seen = new Set();

      if (miniSearch) {
        let miniResults = [];
        try {
          miniResults = miniSearch.search(rawQuery, {
            prefix: true,
            fuzzy: 0.2,
            combineWith: "AND",
            boost: { sectionTitle: 3, chapterTitle: 2, chapterLabel: 1 },
          });
        } catch (error) {
          miniResults = [];
        }
        miniResults.forEach((result) => {
          const doc = searchDocs.get(result.id);
          if (!doc) return;
          const { chapter, section } = doc;
          const title = section.title || chapter.title || "";
          const text = section.text || "";
          const terms = Array.isArray(result.terms) ? result.terms : [];
          const needles = buildNeedles(query, terms);
          const textMatch = findFirstMatch(text, needles);
          ranked.push({
            chapter,
            section,
            title,
            terms,
            snippet: makeSnippet(text, query, terms, textMatch.index, textMatch.length),
          });
          seen.add(result.id);
        });
      }

      const fallbackMatches = [];
      searchIndex.forEach((chapter, chapterOrder) => {
        (chapter.sections || []).forEach((section, sectionOrder) => {
          const key = `${chapter.url}#${section.id || "intro"}`;
          if (seen.has(key)) return;
          const title = section.title || chapter.title || "";
          const titleN = normalize(title);
          const textN = normalize(section.text || "");
          const inTitle = titleN.includes(query);
          const textIndex = textN.indexOf(query);
          if (!inTitle && textIndex === -1) return;
          const score = inTitle ? (titleN.startsWith(query) ? 0 : 1) : 2;
          fallbackMatches.push({
            score,
            order: chapterOrder * 1000 + sectionOrder,
            chapter,
            section,
            title,
            terms: [],
            snippet: makeSnippet(section.text || "", query, [], textIndex, query.length),
          });
          seen.add(key);
        });
      });

      fallbackMatches.sort((a, b) => a.score - b.score || a.order - b.order);
      const top = [...ranked, ...fallbackMatches].slice(0, 14);

      if (!top.length) {
        panel.innerHTML = `<p class="search-empty">По запросу «${escapeHtml(input.value.trim())}» ничего не найдено. Попробуйте другое слово или его часть.</p>`;
        openPanel();
        return;
      }

      panel.innerHTML = top
        .map((match, index) => {
          const href = `${bookRoot}${match.chapter.url}${match.section.id ? `#${match.section.id}` : ""}`;
          const isChapterStart = !match.section.id;
          const meta = isChapterStart
            ? match.chapter.label
            : [match.chapter.label, match.chapter.title].filter(Boolean).join(" · ");
          const title = match.section.title || match.chapter.title;
          return `
            <a class="search-result" role="option" data-index="${index}" href="${escapeHtml(href)}">
              <span class="search-result-meta">${escapeHtml(meta)}</span>
              <span class="search-result-title">${highlight(title, query, match.terms || [])}</span>
              <span class="search-result-snippet">${match.snippet}</span>
            </a>
          `;
        })
        .join("");
      syncLinks(panel);
      openPanel();
    };

    const setSelected = (next) => {
      const links = Array.from(panel.querySelectorAll(".search-result"));
      if (!links.length) return;
      selected = (next + links.length) % links.length;
      links.forEach((link, index) => {
        link.classList.toggle("is-selected", index === selected);
        link.setAttribute("aria-selected", String(index === selected));
      });
      links[selected].scrollIntoView({ block: "nearest" });
    };

    input.addEventListener("input", runSearch);
    input.addEventListener("focus", () => {
      if (input.value.trim().length >= 2) runSearch();
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (panel.hidden) runSearch();
        setSelected(selected + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelected(selected - 1);
      } else if (event.key === "Enter") {
        const links = Array.from(panel.querySelectorAll(".search-result"));
        const link = links[selected >= 0 ? selected : 0];
        if (link) {
          event.preventDefault();
          window.location.href = link.href;
        }
      } else if (event.key === "Escape") {
        closePanel();
        input.blur();
      }
    });

    document.addEventListener("keydown", (event) => {
      const target = event.target;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable);
      if ((event.key === "/" && !typing) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        setNav(true);
        input.focus();
        input.select();
      }
    });

    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Node)) return;
      if (!search.contains(event.target) && !panel.contains(event.target)) closePanel();
    });

    window.addEventListener("resize", () => {
      if (!panel.hidden) positionPanel();
    });

    panel.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });
  }

  document.addEventListener("click", (event) => {
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!anchor) return;
    const next = decorateHref(
      anchor.getAttribute("href"),
      root.dataset.style || "classic",
      root.dataset.theme || "paper",
    );
    if (next) anchor.setAttribute("href", next);
  }, true);

  /* --- Поповеры для определений и перекрёстных ссылок -------------------- */

  const popoverDefinitions =
    (window.BOOK_POPOVERS && window.BOOK_POPOVERS.definitions) || {};
  const definitionById = new Map();
  Object.entries(popoverDefinitions).forEach(([key, value]) => {
    const id = key.split("#")[1];
    if (id && !definitionById.has(id)) definitionById.set(id, value);
  });

  const bookScript = document.querySelector('script[src*="assets/book.js"]');
  let bookBaseHref = "";
  if (bookScript) {
    try {
      const scriptUrl = new URL(bookScript.getAttribute("src"), window.location.href);
      scriptUrl.search = "";
      scriptUrl.hash = "";
      bookBaseHref = scriptUrl.href.replace(/assets\/book\.js$/, "");
    } catch (error) {
      bookBaseHref = "";
    }
  }

  if (bookBaseHref) {
    const popover = document.createElement("div");
    popover.className = "ref-popover";
    popover.id = "ref-popover";
    popover.setAttribute("role", "tooltip");
    popover.hidden = true;
    document.body.appendChild(popover);

    let activeAnchor = null;
    let showTimer = null;
    let hideTimer = null;

    const clearTimers = () => {
      if (showTimer) {
        window.clearTimeout(showTimer);
        showTimer = null;
      }
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
    };

    const hidePopover = () => {
      clearTimers();
      if (!popover.hidden) {
        popover.hidden = true;
        popover.innerHTML = "";
      }
      if (activeAnchor) {
        activeAnchor.removeAttribute("aria-describedby");
        activeAnchor = null;
      }
    };

    const triggerFromEvent = (target) => {
      if (!(target instanceof Element)) return null;
      const anchor = target.closest("a[href]");
      if (!anchor) return null;
      if (!anchor.closest("main.content")) return null;
      if (
        anchor.closest(
          ".chapter-card, .chapter-nav, .ref-grid, .ref-popover, .reading-tools, .search-result, .glossary-index, a[download]",
        )
      ) {
        return null;
      }
      return anchor;
    };

    const resolveReference = (anchor) => {
      const raw = anchor.getAttribute("href") || "";
      if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) return null;
      let url;
      try {
        url = new URL(raw, window.location.href);
      } catch (error) {
        return null;
      }
      let hash = "";
      if (url.hash) {
        try {
          hash = decodeURIComponent(url.hash.slice(1));
        } catch (error) {
          hash = url.hash.slice(1);
        }
      }
      url.search = "";
      url.hash = "";
      if (!url.href.startsWith(bookBaseHref)) return null;
      let rel = url.href.slice(bookBaseHref.length);
      try {
        rel = decodeURIComponent(rel);
      } catch (error) {
        // оставляем как есть, если путь не декодируется
      }
      return { rel, hash };
    };

    const excerpt = (text, limit = 230) => {
      const clean = String(text || "").replace(/\s+/g, " ").trim();
      if (clean.length <= limit) return clean;
      const cut = clean.slice(0, limit);
      const lastSpace = cut.lastIndexOf(" ");
      return `${(lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
    };

    const buildPopoverContent = (anchor) => {
      const reference = resolveReference(anchor);
      if (!reference) return null;

      if (reference.hash.startsWith("term-")) {
        const definition =
          popoverDefinitions[`${reference.rel}#${reference.hash}`] ||
          definitionById.get(reference.hash);
        if (!definition) return null;
        const source = [definition.chapterLabel, definition.chapterTitle].filter(Boolean).join(" · ");
        return {
          kind: "definition",
          sourceUrl: definition.chapterUrl,
          html: `
            <p class="ref-popover-kicker">Определение</p>
            <p class="ref-popover-term">${escapeHtml(definition.term || "")}${definition.termEn ? ` <span class="ref-popover-en">${escapeHtml(definition.termEn)}</span>` : ""}</p>
            <div class="ref-popover-body">${definition.bodyHtml || `<p>${escapeHtml(definition.definition || "")}</p>`}</div>
            ${source ? `<p class="ref-popover-source">${escapeHtml(source)}</p>` : ""}
          `,
        };
      }

      const chapter = searchIndex.find((item) => item.url === reference.rel);
      if (!chapter) return null;

      if (reference.hash) {
        const section = (chapter.sections || []).find((item) => item.id === reference.hash);
        if (!section) return null;
        return {
          kind: "section",
          sourceUrl: chapter.url,
          html: `
            <p class="ref-popover-kicker">${escapeHtml(chapter.label || chapter.title || "")}</p>
            <p class="ref-popover-title">${escapeHtml(section.title || chapter.title || "")}</p>
            <p class="ref-popover-text">${escapeHtml(excerpt(section.text))}</p>
            <p class="ref-popover-source">${escapeHtml(chapter.title || "")}</p>
          `,
        };
      }

      const summary =
        chapter.lede ||
        (chapter.sections && chapter.sections[0] && chapter.sections[0].text) ||
        "";
      if (!summary) return null;
      return {
        kind: "chapter",
        sourceUrl: chapter.url,
        html: `
          <p class="ref-popover-kicker">${escapeHtml(chapter.label || "Глава")}</p>
          <p class="ref-popover-title">${escapeHtml(chapter.title || "")}</p>
          <p class="ref-popover-text">${escapeHtml(excerpt(summary))}</p>
        `,
      };
    };

    const positionPopover = (anchor) => {
      const rect = anchor.getBoundingClientRect();
      const margin = 12;
      const gap = 10;
      popover.style.left = "0px";
      popover.style.top = "0px";
      popover.style.visibility = "hidden";
      popover.hidden = false;
      const width = popover.offsetWidth;
      const height = popover.offsetHeight;
      let left = rect.left + rect.width / 2 - width / 2;
      left = Math.min(Math.max(margin, left), Math.max(margin, window.innerWidth - width - margin));
      let top = rect.bottom + gap;
      let placement = "bottom";
      if (top + height > window.innerHeight - margin && rect.top - gap - height >= margin) {
        top = rect.top - gap - height;
        placement = "top";
      } else if (top + height > window.innerHeight - margin) {
        top = Math.max(margin, window.innerHeight - height - margin);
        placement = "top";
      }
      const arrowX = Math.min(Math.max(12, rect.left + rect.width / 2 - left), Math.max(12, width - 12));
      popover.style.left = `${Math.round(left)}px`;
      popover.style.top = `${Math.round(top)}px`;
      popover.style.setProperty("--popover-arrow-x", `${Math.round(arrowX)}px`);
      popover.dataset.placement = placement;
      popover.style.visibility = "";
    };

    const rebasePopoverLinks = (scope, sourceUrl) => {
      if (!sourceUrl) return;
      let current;
      let sourceBase;
      try {
        current = new URL(window.location.href);
        current.search = "";
        current.hash = "";
        sourceBase = new URL(bookBaseHref + sourceUrl);
        sourceBase.search = "";
        sourceBase.hash = "";
      } catch (error) {
        return;
      }
      const fromDirParts = current.pathname.split("/").slice(0, -1);
      scope.querySelectorAll("a[href]").forEach((link) => {
        const raw = link.getAttribute("href") || "";
        if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) return;
        let target;
        try {
          target = new URL(raw, sourceBase);
        } catch (error) {
          return;
        }
        if (target.protocol !== current.protocol || target.host !== current.host) {
          link.setAttribute("href", target.href);
          return;
        }
        if (target.pathname === current.pathname) {
          link.setAttribute("href", `${target.search}${target.hash}` || "#");
          return;
        }
        const targetParts = target.pathname.split("/");
        let common = 0;
        while (
          common < fromDirParts.length &&
          common < targetParts.length - 1 &&
          fromDirParts[common] === targetParts[common]
        ) {
          common += 1;
        }
        const up = "../".repeat(fromDirParts.length - common);
        const relative = up + targetParts.slice(common).join("/");
        link.setAttribute("href", `${relative}${target.search}${target.hash}`);
      });
    };

    const openPopover = (anchor, content) => {
      if (activeAnchor && activeAnchor !== anchor) {
        activeAnchor.removeAttribute("aria-describedby");
      }
      activeAnchor = anchor;
      popover.className = `ref-popover is-${content.kind}`;
      popover.innerHTML = content.html;
      rebasePopoverLinks(popover, content.sourceUrl);
      popover.hidden = false;
      anchor.setAttribute("aria-describedby", "ref-popover");
      positionPopover(anchor);
    };

    const scheduleShow = (anchor) => {
      clearTimers();
      if (activeAnchor === anchor && !popover.hidden) return;
      if (activeAnchor && activeAnchor !== anchor) hidePopover();
      const content = buildPopoverContent(anchor);
      if (!content) return;
      showTimer = window.setTimeout(() => {
        showTimer = null;
        if (anchor.isConnected) openPopover(anchor, content);
      }, 140);
    };

    const scheduleHide = () => {
      clearTimers();
      hideTimer = window.setTimeout(hidePopover, 220);
    };

    document.addEventListener("pointerover", (event) => {
      if (event.pointerType === "touch") return;
      const anchor = triggerFromEvent(event.target);
      if (!anchor) return;
      if (activeAnchor === anchor && !popover.hidden) {
        clearTimers();
        return;
      }
      scheduleShow(anchor);
    });

    document.addEventListener("pointerout", (event) => {
      const anchor = triggerFromEvent(event.target);
      if (!anchor) return;
      if (activeAnchor !== anchor) {
        if (showTimer) {
          window.clearTimeout(showTimer);
          showTimer = null;
        }
        return;
      }
      const related = event.relatedTarget;
      if (related instanceof Node && popover.contains(related)) return;
      scheduleHide();
    });

    popover.addEventListener("pointerenter", () => {
      clearTimers();
    });
    popover.addEventListener("pointerleave", () => {
      scheduleHide();
    });

    document.addEventListener("focusin", (event) => {
      const anchor = triggerFromEvent(event.target);
      if (!anchor) return;
      const content = buildPopoverContent(anchor);
      if (!content) return;
      clearTimers();
      openPopover(anchor, content);
    });

    document.addEventListener("focusout", (event) => {
      const anchor = triggerFromEvent(event.target);
      if (!anchor || activeAnchor !== anchor) return;
      const related = event.relatedTarget;
      if (related instanceof Node && popover.contains(related)) return;
      scheduleHide();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !popover.hidden) hidePopover();
    });

    document.addEventListener(
      "scroll",
      () => {
        if (popover.hidden || !activeAnchor) return;
        const rect = activeAnchor.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
          if (document.activeElement !== activeAnchor) hidePopover();
          return;
        }
        positionPopover(activeAnchor);
      },
      true,
    );
    window.addEventListener("resize", () => {
      if (!popover.hidden && activeAnchor) positionPopover(activeAnchor);
    });
  }

  /* --- Интерактивные схемы: перемещение и масштаб ------------------------ */

  const clampNumber = (value, min, max) => Math.min(max, Math.max(min, value));

  const enhanceDiagram = (figure) => {
    const viewport = figure.querySelector(".diagram-inner");
    if (!viewport || viewport.dataset.zoomReady === "true") return;
    if (figure.hasAttribute("data-static")) return;

    const hasInteractiveContent =
      viewport.querySelector("svg, .space-map, canvas") ||
      Array.from(viewport.children).some((child) => !["IMG", "PICTURE", "FIGCAPTION"].includes(child.tagName));
    if (!hasInteractiveContent) return;

    let stage = viewport.querySelector(":scope > .diagram-stage");
    if (!stage) {
      stage = document.createElement("div");
      stage.className = "diagram-stage";
      while (viewport.firstChild) stage.appendChild(viewport.firstChild);
      viewport.appendChild(stage);
    }

    const toolbar = document.createElement("div");
    toolbar.className = "diagram-toolbar";
    toolbar.innerHTML = `
      <button type="button" data-zoom="out" aria-label="Уменьшить схему" title="Уменьшить">−</button>
      <span class="diagram-zoom-value" aria-live="polite">100%</span>
      <button type="button" data-zoom="in" aria-label="Увеличить схему" title="Увеличить">+</button>
      <button type="button" data-zoom="reset" aria-label="Сбросить масштаб" title="Сбросить">↺</button>
    `;
    figure.appendChild(toolbar);

    viewport.classList.add("is-zoomable");
    viewport.tabIndex = 0;
    viewport.setAttribute(
      "aria-label",
      "Схема. Перетаскивайте для перемещения; масштаб — кнопками, двойным щелчком или Ctrl и колёсико мыши.",
    );

    const MIN_SCALE = 0.5;
    const MAX_SCALE = 2.6;
    const zoomValue = toolbar.querySelector(".diagram-zoom-value");
    let scale = 1;
    let tx = 0;
    let ty = 0;

    const clampPan = () => {
      const vw = viewport.clientWidth;
      const vh = viewport.clientHeight;
      const sw = stage.offsetWidth * scale;
      const sh = stage.offsetHeight * scale;
      const pad = 12;

      if (sw <= vw) {
        const center = (vw - sw) / 2;
        tx = center;
      } else {
        tx = clampNumber(tx, vw - sw - pad, pad);
      }

      if (sh <= vh) {
        const center = (vh - sh) / 2;
        ty = center;
      } else {
        ty = clampNumber(ty, vh - sh - pad, pad);
      }
    };

    const apply = () => {
      stage.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      zoomValue.textContent = `${Math.round(scale * 100)}%`;
    };

    const setZoom = (nextScale, clientX, clientY) => {
      const rect = viewport.getBoundingClientRect();
      const px = typeof clientX === "number" ? clientX - rect.left : rect.width / 2;
      const py = typeof clientY === "number" ? clientY - rect.top : rect.height / 2;
      const newScale = clampNumber(nextScale, MIN_SCALE, MAX_SCALE);
      if (newScale === scale) return;
      const contentX = (px - tx) / scale;
      const contentY = (py - ty) / scale;
      scale = newScale;
      tx = px - contentX * scale;
      ty = py - contentY * scale;
      clampPan();
      apply();
    };

    const resetZoom = () => {
      scale = 1;
      tx = 0;
      ty = 0;
      clampPan();
      apply();
    };

    toolbar.addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest("button[data-zoom]") : null;
      if (!button) return;
      const action = button.dataset.zoom;
      if (action === "in") setZoom(scale * 1.18);
      else if (action === "out") setZoom(scale / 1.18);
      else if (action === "reset") resetZoom();
    });

    viewport.addEventListener("wheel", (event) => {
      const active = document.activeElement === viewport;
      if (!event.ctrlKey && !event.metaKey && !active) return;
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0015);
      setZoom(scale * factor, event.clientX, event.clientY);
    }, { passive: false });

    viewport.addEventListener("dblclick", (event) => {
      if (scale > 1.05) resetZoom();
      else setZoom(1.6, event.clientX, event.clientY);
    });

    const pointers = new Map();
    let drag = null;
    let pinch = null;

    viewport.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      viewport.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.size === 1) {
        drag = { x: event.clientX, y: event.clientY, tx, ty };
        viewport.classList.add("is-dragging");
      } else if (pointers.size === 2) {
        drag = null;
        const [a, b] = Array.from(pointers.values());
        const rect = viewport.getBoundingClientRect();
        pinch = {
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          midX: (a.x + b.x) / 2 - rect.left,
          midY: (a.y + b.y) / 2 - rect.top,
          scale,
          tx,
          ty,
        };
      }
    });

    viewport.addEventListener("pointermove", (event) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.size === 2 && pinch) {
        const [a, b] = Array.from(pointers.values());
        const rect = viewport.getBoundingClientRect();
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const nextScale = clampNumber(pinch.scale * (dist / pinch.dist), MIN_SCALE, MAX_SCALE);
        const midX = (a.x + b.x) / 2 - rect.left;
        const midY = (a.y + b.y) / 2 - rect.top;
        const contentX = (pinch.midX - pinch.tx) / pinch.scale;
        const contentY = (pinch.midY - pinch.ty) / pinch.scale;
        scale = nextScale;
        tx = midX - contentX * scale;
        ty = midY - contentY * scale;
        clampPan();
        apply();
      } else if (pointers.size === 1 && drag) {
        tx = drag.tx + (event.clientX - drag.x);
        ty = drag.ty + (event.clientY - drag.y);
        clampPan();
        apply();
      }
    });

    const endPointer = (event) => {
      pointers.delete(event.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 1) {
        const point = Array.from(pointers.values())[0];
        drag = { x: point.x, y: point.y, tx, ty };
      } else if (pointers.size === 0) {
        drag = null;
        viewport.classList.remove("is-dragging");
      }
    };

    viewport.addEventListener("pointerup", endPointer);
    viewport.addEventListener("pointercancel", endPointer);

    window.addEventListener("resize", () => {
      clampPan();
      apply();
    });

    apply();
    viewport.dataset.zoomReady = "true";
  };

  document.querySelectorAll(".diagram").forEach(enhanceDiagram);
  syncLinks();

  /* --- Мягкий скролл страницы ------------------------------------------- */

  const setupSmoothScroll = () => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const rootEl = document.documentElement;
    const maxScroll = () => Math.max(0, rootEl.scrollHeight - window.innerHeight);
    const clampY = (value) => Math.min(Math.max(value, 0), maxScroll());

    if (reducedMotion || coarsePointer) {
      const scrollToY = (value) => {
        window.scrollTo({
          top: clampY(value),
          left: 0,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      };
      const scrollByY = (delta) => scrollToY(window.scrollY + delta);
      return { scrollToY, scrollByY };
    }

    let current = window.scrollY;
    let target = window.scrollY;
    let rafId = null;
    let animating = false;
    let savedBehavior = null;

    const finish = () => {
      window.scrollTo(0, target);
      animating = false;
      rafId = null;
      if (savedBehavior !== null) {
        rootEl.style.scrollBehavior = savedBehavior;
        savedBehavior = null;
      }
    };

    const tick = () => {
      const diff = target - current;
      if (Math.abs(diff) < 0.6) {
        finish();
        return;
      }
      current += diff * 0.16;
      window.scrollTo(0, current);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (animating) return;
      animating = true;
      if (savedBehavior === null) {
        savedBehavior = rootEl.style.scrollBehavior;
        rootEl.style.scrollBehavior = "auto";
        current = window.scrollY;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const scrollToY = (value) => {
      const next = clampY(value);
      if (animating) {
        target = next;
        return;
      }
      current = window.scrollY;
      target = next;
      start();
    };

    const scrollByY = (delta) => {
      const base = animating ? target : window.scrollY;
      scrollToY(base + delta);
    };

    const findScrollableAncestor = (element) => {
      let node = element;
      while (node && node !== document.body && node !== rootEl) {
        const style = window.getComputedStyle(node);
        if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) {
          return node;
        }
        node = node.parentElement;
      }
      return null;
    };

    window.addEventListener(
      "wheel",
      (event) => {
        if (event.ctrlKey || event.metaKey || event.defaultPrevented) return;
        const targetEl = event.target instanceof Element ? event.target : null;
        if (!targetEl) return;
        if (targetEl.closest(".diagram-inner.is-zoomable, .search-panel, .prefs-panel")) return;
        if (findScrollableAncestor(targetEl)) return;

        let delta = event.deltaY;
        if (event.deltaMode === 1) delta *= 16;
        else if (event.deltaMode === 2) delta *= window.innerHeight;
        if (!delta) return;

        event.preventDefault();
        if (!animating) {
          current = window.scrollY;
          target = window.scrollY;
        }
        target = clampY(target + delta);
        start();
      },
      { passive: false },
    );

    window.addEventListener(
      "scroll",
      () => {
        if (!animating) {
          current = window.scrollY;
          target = window.scrollY;
        }
      },
      { passive: true },
    );

    window.addEventListener("resize", () => {
      if (!animating) {
        current = window.scrollY;
        target = window.scrollY;
      }
    });

    return { scrollToY, scrollByY };
  };

  const smoothScroll = setupSmoothScroll();

  /* --- Горячие клавиши чтения: J/K и < > -------------------------------- */

  const jumpToHeading = (direction) => {
    const headings = Array.from(document.querySelectorAll("main h2, main h3")).filter(
      (el) => !el.closest(".sidebar") && el.offsetParent !== null,
    );
    if (!headings.length) return;

    const offset = window.innerWidth <= 960 ? 64 : 24;
    const anchor = window.scrollY + offset;
    const tops = headings.map((el) => el.getBoundingClientRect().top + window.scrollY);

    let index = -1;
    if (direction > 0) {
      index = tops.findIndex((top) => top > anchor + 2);
      if (index === -1) return;
    } else {
      for (let i = tops.length - 1; i >= 0; i -= 1) {
        if (tops[i] < anchor - 2) {
          index = i;
          break;
        }
      }
      if (index === -1) {
        smoothScroll.scrollToY(0);
        return;
      }
    }
    smoothScroll.scrollToY(Math.max(0, tops[index] - offset));
  };

  const isEditableTarget = (target) =>
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable);

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isEditableTarget(event.target)) return;

    if (event.code === "KeyJ") {
      event.preventDefault();
      smoothScroll.scrollByY(-160);
      return;
    }
    if (event.code === "KeyK") {
      event.preventDefault();
      smoothScroll.scrollByY(160);
      return;
    }

    if (event.key === "[" || event.code === "BracketLeft") {
      const prevLink = document.querySelector(".chapter-nav > a:not(.is-next)");
      if (prevLink) {
        event.preventDefault();
        window.location.href = prevLink.href;
      }
      return;
    }
    if (event.key === "]" || event.code === "BracketRight") {
      const nextLink = document.querySelector(".chapter-nav > a.is-next");
      if (nextLink) {
        event.preventDefault();
        window.location.href = nextLink.href;
      }
      return;
    }

    const isNextHeading = event.key === ">" || event.code === "Period";
    const isPrevHeading = event.key === "<" || event.code === "Comma";
    if (isNextHeading) {
      event.preventDefault();
      jumpToHeading(1);
    } else if (isPrevHeading) {
      event.preventDefault();
      jumpToHeading(-1);
    }
  });

  const isContentPage =
    Boolean(document.querySelector("article.chapter")) ||
    /(?:^|\/)(?:m|l)\d{2}(?:[\/-]|\.html)/i.test(window.location.pathname);

  if (isContentPage && !document.querySelector(".reading-tools")) {
    const tools = document.createElement("div");
    tools.className = "reading-tools";
    tools.innerHTML = `
      <div class="keys-hint" aria-label="Горячие клавиши чтения">
        <span><kbd>J</kbd><kbd>K</kbd> <span class="keys-hint-sep" aria-hidden="true">·</span> вверх / вниз</span>
        <div class="keys-hint-row">
          <span><kbd>&lt;</kbd><kbd>&gt;</kbd> <span class="keys-hint-sep" aria-hidden="true">·</span> заголовки</span>
          <span><kbd>[</kbd><kbd>]</kbd> <span class="keys-hint-sep" aria-hidden="true">·</span> главы</span>
        </div>
      </div>
    `;
    document.body.appendChild(tools);
  }

  /* --- Локальные отметки чтения и «продолжить чтение» -------------------- */

  const readingScript = Array.from(document.scripts).find((script) =>
    /assets\/book\.js(?:\?|$)/.test(script.getAttribute("src") || ""),
  );
  const readingSrc = readingScript ? readingScript.getAttribute("src") : "assets/book.js";
  const readingRoot = readingSrc.replace(/assets\/book\.js(?:\?.*)?$/, "");

  const normalizeReading = (value) => ({
    read: value && typeof value === "object" && value.read && typeof value.read === "object" ? value.read : {},
    last: value && typeof value === "object" && value.last && typeof value.last === "object" ? value.last : null,
  });

  const readLocalReading = () => {
    try {
      const raw = readPref("book-reading");
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed) return normalizeReading(parsed);
    } catch (error) {
      // повреждённое локальное состояние — начинаем заново
    }
    return { read: {}, last: null };
  };

  const writeLocalReading = (state) => {
    writePref("book-reading", JSON.stringify(state));
  };

  const loadEffectiveReading = (local = readLocalReading()) => {
    const fromFile = normalizeReading(window.BOOK_READING);
    const read = { ...fromFile.read };
    Object.keys(local.read).forEach((id) => {
      read[id] = Boolean(local.read[id]);
    });
    return {
      read,
      last: local.last || fromFile.last,
    };
  };

  const buildReadingPayload = () => {
    const effective = loadEffectiveReading();
    const readList = Object.keys(effective.read).filter((id) => effective.read[id]);
    return {
      updated: new Date().toISOString().slice(0, 10),
      read: readList,
      last: effective.last
        ? { id: effective.last.id, title: effective.last.title, url: effective.last.url }
        : null,
    };
  };

  const exportReading = () => {
    const payload = buildReadingPayload();
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "reading.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const readingFileDbName = "book-reading-files";
  const readingFileStore = "handles";
  const readingHandleKey = "reading-json";

  const openReadingDb = () =>
    new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("no-indexeddb"));
        return;
      }
      const request = window.indexedDB.open(readingFileDbName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(readingFileStore)) {
          request.result.createObjectStore(readingFileStore);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("indexeddb-error"));
    });

  const getStoredReadingHandle = async () => {
    try {
      const db = await openReadingDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(readingFileStore, "readonly");
        const req = tx.objectStore(readingFileStore).get(readingHandleKey);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (error) {
      return null;
    }
  };

  const storeReadingHandle = async (handle) => {
    try {
      const db = await openReadingDb();
      await new Promise((resolve) => {
        const tx = db.transaction(readingFileStore, "readwrite");
        tx.objectStore(readingFileStore).put(handle, readingHandleKey);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } catch (error) {
      // без IndexedDB handle не переживёт перезагрузку, но запись сработает
    }
  };

  const ensureReadingHandlePermission = async (handle) => {
    try {
      if (!handle || typeof handle.queryPermission !== "function") return false;
      if ((await handle.queryPermission({ mode: "readwrite" })) === "granted") return true;
      if (typeof handle.requestPermission !== "function") return false;
      return (await handle.requestPermission({ mode: "readwrite" })) === "granted";
    } catch (error) {
      return false;
    }
  };

  const writeReadingToHandle = async (handle, payload) => {
    const writable = await handle.createWritable();
    await writable.write(`${JSON.stringify(payload, null, 2)}\n`);
    await writable.close();
  };

  const setReadingStatus = (button, text) => {
    const markerEl = button ? button.closest(".read-marker") : null;
    const statusEl = markerEl
      ? markerEl.querySelector("[data-reading-status]")
      : document.querySelector("[data-reading-status]");
    if (statusEl) statusEl.textContent = text;
  };

  const persistReadingToFile = async ({ button = null, silent = false } = {}) => {
    try {
      let handle = await getStoredReadingHandle();
      if (handle && !(await ensureReadingHandlePermission(handle))) handle = null;

      if (!handle) {
        if (typeof window.showOpenFilePicker !== "function") {
          setReadingStatus(button, "Браузер не поддерживает прямую запись — используй «Скачать».");
          return false;
        }
        const handles = await window.showOpenFilePicker({
          multiple: false,
          types: [
            {
              description: "reading.json",
              accept: { "application/json": [".json"] },
            },
          ],
        });
        handle = handles[0];
        if (!handle) return false;
        await storeReadingHandle(handle);
      }

      await writeReadingToHandle(handle, buildReadingPayload());
      setReadingStatus(button, "Сохранено в reading.json. Пересобери справочник, чтобы обновить страницы.");
      if (button) button.classList.add("is-saved");
      return true;
    } catch (error) {
      if (error && error.name === "AbortError") {
        if (!silent) setReadingStatus(button, "Файл не выбран — отметка пока только в браузере.");
        return "aborted";
      }
      setReadingStatus(button, "Не удалось записать файл — сохрани через «Скачать».");
      return false;
    }
  };

  const updateReadingUi = (state) => {
    document.querySelectorAll(".sidebar .nav-link .nav-read-mark").forEach((mark) => mark.remove());
    document.querySelectorAll(".sidebar .nav-link").forEach((link) => {
      const href = link.getAttribute("href") || "";
      const match = href.match(/(m\d{2})\/(l\d{2})-[^/?#]+\.html/i);
      if (!match) return;
      const id = `${match[1].toUpperCase()}.${match[2].toUpperCase()}`;
      if (state.read[id]) {
        const mark = document.createElement("span");
        mark.className = "nav-read-mark";
        mark.setAttribute("aria-label", "прочитано");
        mark.textContent = "✓";
        link.appendChild(mark);
      }
    });

    document.querySelectorAll("[data-chapter-read]").forEach((element) => {
      const id = element.getAttribute("data-chapter-read");
      const isRead = Boolean(state.read[id]);
      element.textContent = isRead ? "Прочитано" : "Не отмечено";
      element.classList.toggle("is-read", isRead);
      element.classList.toggle("is-muted", !isRead);
    });

    document.querySelectorAll("[data-continue-reading]").forEach((box) => {
      if (!state.last || !state.last.url || !state.last.title) return;
      box.innerHTML = "";
      const link = document.createElement("a");
      link.href = `${readingRoot}${state.last.url}`;
      link.textContent = `Продолжить: ${state.last.title}`;
      box.appendChild(link);
    });

    document.querySelectorAll("[data-export-reading]").forEach((button) => {
      if (button.dataset.exportBound === "true") return;
      button.dataset.exportBound = "true";
      button.addEventListener("click", exportReading);
    });

    document.querySelectorAll("[data-save-reading]").forEach((button) => {
      if (button.dataset.saveBound === "true") return;
      button.dataset.saveBound = "true";
      button.addEventListener("click", () => {
        persistReadingToFile({ button });
      });
    });

    syncLinks();
  };

  const chapterArticle = document.querySelector("article.chapter");
  if (chapterArticle) {
    const match = window.location.pathname.match(/\/?(m\d{2})\/(l\d{2})-([^/]+)\.html$/i);
    if (match) {
      const lessonId = `${match[1].toUpperCase()}.${match[2].toUpperCase()}`;
      const h1 = chapterArticle.querySelector("h1");
      const title = h1 ? h1.textContent.trim() : lessonId;
      const relativeUrl = `${match[1].toLowerCase()}/${match[2].toLowerCase()}-${match[3]}.html`;
      const localState = readLocalReading();
      localState.last = { id: lessonId, title, url: relativeUrl };
      writeLocalReading(localState);
      let effective = loadEffectiveReading(localState);

      const marker = document.createElement("div");
      marker.className = "read-marker";
      marker.innerHTML = `
        <button type="button" class="read-toggle" aria-pressed="false">
          <span class="read-toggle-icon" aria-hidden="true">○</span>
          <span class="read-toggle-text">Отметить главу прочитанной</span>
        </button>
        <button type="button" class="read-export" data-save-reading title="Записать отметки напрямую в learning/reading.json">Сохранить в файл</button>
        <button type="button" class="read-export" data-export-reading title="Скачать reading.json, если прямая запись недоступна">Скачать</button>
        <span class="read-marker-status" data-reading-status aria-live="polite"></span>
        <span class="read-marker-note">Отметка локальная до сохранения в <code>learning/reading.json</code>.</span>
      `;
      const nav = chapterArticle.querySelector(".chapter-nav");
      if (nav) nav.parentElement.insertBefore(marker, nav);
      else chapterArticle.appendChild(marker);

      const button = marker.querySelector(".read-toggle");
      const icon = marker.querySelector(".read-toggle-icon");
      const text = marker.querySelector(".read-toggle-text");
      const syncButton = () => {
        const isRead = Boolean(effective.read[lessonId]);
        button.setAttribute("aria-pressed", String(isRead));
        icon.textContent = isRead ? "✓" : "○";
        text.textContent = isRead ? "Глава прочитана" : "Отметить главу прочитанной";
      };
      syncButton();
      button.addEventListener("click", async () => {
        const next = !Boolean(effective.read[lessonId]);
        localState.read[lessonId] = next;
        writeLocalReading(localState);
        effective = loadEffectiveReading(localState);
        syncButton();
        updateReadingUi(effective);
        if (!localState.noAutoFile) {
          const result = await persistReadingToFile({ silent: true });
          if (result === "aborted") {
            localState.noAutoFile = true;
            writeLocalReading(localState);
            setReadingStatus(button, "Файл не выбран — отметка пока только в браузере; можно нажать «Сохранить в файл».");
          }
        }
      });
      updateReadingUi(effective);
    } else {
      updateReadingUi(loadEffectiveReading());
    }
  } else {
    updateReadingUi(loadEffectiveReading());
  }

  /* --- Полоса прогресса чтения ------------------------------------------ */

  const progress = document.querySelector(".reading-progress span");
  const article = document.querySelector("article.chapter");

  if (progress && article) {
    let ticking = false;

    const update = () => {
      ticking = false;
      const rect = article.getBoundingClientRect();
      const viewport = window.innerHeight;
      const total = rect.height - viewport;
      const scrolled = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
      const ratio = total > 0 ? scrolled / total : 1;
      progress.style.width = `${Math.round(ratio * 100)}%`;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }
})();
