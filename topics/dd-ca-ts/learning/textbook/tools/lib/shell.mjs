import { escapeHtml } from "./manifest.mjs";

export const REF_PAGES = [
  { file: "progress.html", label: "Обзор", title: "Обзор обучения", icon: "overview" },
  { file: "course.html", label: "Курс", title: "Курс и главы", icon: "course" },
  { file: "grades.html", label: "Дневник", title: "Дневник успеваемости", icon: "grades" },
  { file: "journal.html", label: "Журнал", title: "Журнал занятий", icon: "journal" },
  { file: "review.html", label: "Повторение", title: "Повторение", icon: "review" },
  { file: "glossary.html", label: "Глоссарий", title: "Глоссарий терминов", icon: "glossary" },
];

const ICONS = {
  overview: `<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>`,
  course: `<path d="M9 4 4 6v14l5-2 6 2 5-2V4l-5 2-6-2Z"/><path d="M9 4v14M15 6v14"/>`,
  grades: `<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m9 12 2 2 4-4"/>`,
  journal: `<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>`,
  review: `<path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>`,
  glossary: `<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h12"/><path d="M9 8h6M9 12h6"/>`,
};

export const iconSvg = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;

export const HUB_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>`;

export const createShell = ({ manifest, bookRoot }) => {
  const { config } = manifest;

  const prefixFor = (relPath) => {
    const depth = relPath.split("/").length - 1;
    return "../".repeat(depth);
  };

  const refGridHtml = (relPath, prefix) => {
    const tiles = REF_PAGES.map((page) => {
      const active = relPath === page.file ? ' is-active" aria-current="page' : "";
      return `          <a class="ref-tile${active}" href="${prefix}${page.file}" title="${escapeHtml(page.title)}" aria-label="${escapeHtml(page.title)}">${iconSvg(page.icon)}<span>${escapeHtml(page.label)}</span></a>`;
    }).join("\n");
    return `        <div class="ref-grid" role="group" aria-label="Справочник и прогресс">\n${tiles}\n        </div>`;
  };

  const navHtml = (relPath, prefix) => {
    const modules = manifest.modules
      .map((module) => {
        const items = module.entries
          .map((entry) => {
            if (entry.planned) {
              return `            <li><span class="nav-link is-planned"><span class="nav-id">${escapeHtml(entry.lesson || entry.id)}</span><span>${escapeHtml(entry.navTitle)}</span></span></li>`;
            }
            const active = relPath === entry.htmlRel ? ' is-active" aria-current="page' : "";
            const idLabel = entry.lesson || entry.id;
            return `            <li><a class="nav-link${active}" href="${prefix}${escapeHtml(entry.htmlRel)}"><span class="nav-id">${escapeHtml(idLabel)}</span><span>${escapeHtml(entry.navTitle)}</span></a></li>`;
          })
          .join("\n");
        return `        <div class="nav-module">
          <p class="nav-module-label">${escapeHtml(module.navLabel)}</p>
          <ul class="nav-list">
${items}
          </ul>
        </div>`;
      })
      .join("\n\n");
    return `<nav>\n${modules}\n      </nav>`;
  };

  const sidebarHtml = (relPath, prefix) => {
    const brandHref = `${prefix}index.html`;
    const hubHref = `${prefix}${config.hubHref.replace(/^\.\//, "")}`;
    return `    <aside class="sidebar" id="sidebar" aria-label="Оглавление учебника">
      <a class="brand" href="${escapeHtml(brandHref)}">
        <span class="brand-mark" aria-hidden="true">${escapeHtml(config.brandMark)}</span>
        <span>
          <span class="brand-title">${escapeHtml(config.shortTitle)}</span>
          <span class="brand-sub">${escapeHtml(config.subtitle)}</span>
        </span>
      </a>
      <a class="hub-link" href="${escapeHtml(hubHref)}">
        ${HUB_ICON}
        <span>Все учебники</span>
      </a>
${refGridHtml(relPath, prefix)}

      ${navHtml(relPath, prefix)}

      <p class="sidebar-foot">
        Главы добавляются по мере прохождения уроков. Предыдущие главы сохраняются.
      </p>
    </aside>`;
  };

  const renderShell = ({
    relPath,
    title,
    mobileTitle,
    content,
    containerClass = "",
    footer = "",
    afterLayout = "",
    comment = "",
  }) => {
    const prefix = prefixFor(relPath);
    const wrappedContent = containerClass
      ? `      <div class="${containerClass}">\n${content}${footer ? `\n\n        <footer class="book-footer">\n          <p>${footer}</p>\n        </footer>` : ""}\n      </div>`
      : content;
    const commentLine = comment ? `  <!-- ${comment} -->\n` : "";
    return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/svg+xml" href="${prefix}assets/favicon.svg">
  <title>${escapeHtml(title)}</title>
  <script src="${prefix}assets/theme-init.js"></script>
  <link rel="stylesheet" href="${prefix}assets/book.css">
  <link rel="stylesheet" href="${prefix}assets/brutalist.css">
</head>
<body>
${commentLine}  <a class="skip-link" href="#content">К содержанию</a>
  <div class="reading-progress" aria-hidden="true"><span></span></div>

  <header class="mobile-bar">
    <button class="menu-button" type="button" data-menu-toggle aria-expanded="false" aria-controls="sidebar">
      <span aria-hidden="true">☰</span> Оглавление
    </button>
    <span class="mobile-bar-title">${escapeHtml(mobileTitle || title)}</span>
  </header>

  <div class="layout">
${sidebarHtml(relPath, prefix)}

    <div class="sidebar-backdrop" data-close-sidebar aria-hidden="true"></div>

    <main class="content" id="content">
${wrappedContent}
    </main>
  </div>
${afterLayout ? `\n${afterLayout}\n` : ""}
  <script src="${prefix}assets/reading-state.js"></script>
  <script src="${prefix}assets/vendor/minisearch.js"></script>
  <script src="${prefix}assets/search-index.js"></script>
  <script src="${prefix}assets/book.js"></script>
</body>
</html>
`;
  };

  const chapterNav = (chapter) => {
    const { prev, next } = manifest.navFor(chapter);
    const prefix = prefixFor(chapter.htmlRel);
    const prevTitle = prev
      ? `${prev.id} · ${prev.title}`
      : chapter.module === "M00"
        ? "Вводная глава"
        : "Начало курса";
    const prevHtml = prev
      ? `<a href="${escapeHtml(prefix + prev.htmlRel)}">
            <span class="nav-dir">← Предыдущая глава</span>
            <span class="nav-title">${escapeHtml(prevTitle)}</span>
          </a>`
      : `<span class="is-disabled">
            <span class="nav-dir">Начало</span>
            <span class="nav-title">${escapeHtml(prevTitle)}</span>
          </span>`;

    let nextHtml;
    if (next && !next.planned) {
      nextHtml = `<a class="is-next" href="${escapeHtml(prefix + next.htmlRel)}">
            <span class="nav-dir">Следующая глава →</span>
            <span class="nav-title">${escapeHtml(`${next.id} · ${next.title}`)}</span>
          </a>`;
    } else if (next && next.planned) {
      nextHtml = `<span class="is-next is-disabled">
            <span class="nav-dir">Следующая глава →</span>
            <span class="nav-title">${escapeHtml(`${next.id} · ${next.title} (скоро)`)}</span>
          </span>`;
    } else {
      nextHtml = `<span class="is-next is-disabled">
            <span class="nav-dir">Следующая глава →</span>
            <span class="nav-title">Следующих глав пока нет</span>
          </span>`;
    }
    return `<nav class="chapter-nav" aria-label="Навигация по главам">
          ${prevHtml}
          ${nextHtml}
        </nav>`;
  };

  return { renderShell, chapterNav, prefixFor, sidebarHtml };
};
