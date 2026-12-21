import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const bookRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const topicRoot = path.resolve(bookRoot, "..", "..");
const slug = path.basename(topicRoot);
const stateDir = path.join(topicRoot, "learning", "state");
const lessonsDir = path.join(topicRoot, "learning", "lessons");
const curriculumPath = path.join(topicRoot, "curriculum", "index.md");

const now = new Date();
const pad = (value) => String(value).padStart(2, "0");
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const generatedAt = `${today} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

const refPages = [
  { file: "progress.html", label: "Обзор", title: "Обзор обучения", icon: "overview" },
  { file: "course.html", label: "Курс", title: "Курс и главы", icon: "course" },
  { file: "grades.html", label: "Дневник", title: "Дневник успеваемости", icon: "grades" },
  { file: "journal.html", label: "Журнал", title: "Журнал занятий", icon: "journal" },
  { file: "review.html", label: "Повторение", title: "Повторение", icon: "review" },
  { file: "glossary.html", label: "Глоссарий", title: "Глоссарий терминов", icon: "glossary" },
];

const icons = {
  overview: `<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>`,
  course: `<path d="M9 4 4 6v14l5-2 6 2 5-2V4l-5 2-6-2Z"/><path d="M9 4v14M15 6v14"/>`,
  grades: `<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m9 12 2 2 4-4"/>`,
  journal: `<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>`,
  review: `<path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>`,
  glossary: `<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h12"/><path d="M9 8h6M9 12h6"/>`,
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const mdInline = (value) =>
  escapeHtml(String(value ?? "—").trim() || "—")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

const cleanCell = (value) => String(value ?? "").replace(/`/g, "").trim();

const readText = (file, fallback = "") => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : fallback);

const splitRow = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

const parseTables = (markdown) => {
  const lines = markdown.split(/\r?\n/);
  const tables = [];
  let section = "";
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (/^##\s+/.test(line)) {
      section = line.replace(/^##\s+/, "").trim();
      index += 1;
      continue;
    }
    const next = lines[index + 1] || "";
    if (line.includes("|") && /^\s*\|?\s*:?-{2,}/.test(next)) {
      const headers = splitRow(line);
      const rows = [];
      index += 2;
      while (index < lines.length && lines[index].includes("|")) {
        const row = splitRow(lines[index]);
        if (row.some((cell) => cell && cell !== "—" && cell !== "-")) rows.push(row);
        index += 1;
      }
      tables.push({ section, headers, rows });
      continue;
    }
    index += 1;
  }
  return tables;
};

const parseFields = (markdown) => {
  const fields = {};
  const head = markdown.split(/\r?\n##\s+/)[0];
  for (const line of head.split(/\r?\n/)) {
    const match = line.match(/^- \*\*(.+?):\*\*\s*(.*)$/);
    if (match) {
      let value = match[2].trim();
      const key = match[1].trim();
      fields[key] = value;
    }
  }
  return fields;
};

const getField = (fields, prefix) => {
  const key = Object.keys(fields).find((item) => item.startsWith(prefix));
  return key ? fields[key] : "";
};

const tableObjects = (table) => {
  if (!table) return [];
  return table.rows.map((row) => {
    const object = {};
    table.headers.forEach((header, cellIndex) => {
      object[cleanCell(header)] = row[cellIndex] ?? "";
    });
    return object;
  });
};

const findTable = (tables, predicate) => tables.find((table) => predicate(table.headers.map(cleanCell)));

/* ----------------------------- Источники данных --------------------------- */

const progressMd = readText(path.join(stateDir, "progress.md"));
const progressFields = parseFields(progressMd);
const progressTables = parseTables(progressMd);

const progressModules = tableObjects(
  findTable(progressTables, (headers) => headers.includes("Модуль") && headers.includes("Статус")),
);
const activeTasks = tableObjects(
  findTable(progressTables, (headers) => headers.includes("ID") && headers.includes("Статус") && headers.includes("Тип")),
);

const reviewMd = readText(path.join(stateDir, "review-queue.md"));
const reviewTable = findTable(
  parseTables(reviewMd),
  (headers) => headers.includes("Тема") && headers.includes("Следующее повторение"),
);
const reviewItems = tableObjects(reviewTable).map((row) => ({
  topic: row["Тема"] || "",
  lesson: row["Модуль/урок"] || "",
  result: row["Последний результат"] || "",
  interval: row["Интервал (дней)"] || row["Интервал"] || "",
  nextDate: cleanCell(row["Следующее повторение"] || ""),
  status: cleanCell(row["Статус"] || ""),
  comment: row["Комментарий"] || "",
}));

const diaryMd = readText(path.join(stateDir, "diary.md"));
const diaryExists = Boolean(diaryMd);
const diaryFields = parseFields(diaryMd);
const diaryTables = parseTables(diaryMd);
const attempts = tableObjects(
  findTable(diaryTables, (headers) => headers.includes("ID") && headers.includes("Балл") && headers.includes("Вердикт")),
).map((row) => ({
  date: cleanCell(row["Дата"] || ""),
  id: cleanCell(row["ID"] || ""),
  module: cleanCell(row["Модуль"] || ""),
  type: cleanCell(row["Тип"] || ""),
  attempt: cleanCell(row["Попытка"] || ""),
  score: cleanCell(row["Балл"] || ""),
  grade: cleanCell(row["Оценка"] || ""),
  verdict: cleanCell(row["Вердикт"] || ""),
  critical: cleanCell(row["Крит. ошибки"] || ""),
  protocol: cleanCell(row["Протокол"] || ""),
}));
const credits = tableObjects(
  findTable(diaryTables, (headers) => headers.includes("Модуль") && headers.includes("Зачёт")),
).map((row) => ({
  module: cleanCell(row["Модуль"] || ""),
  works: row["Обязательные работы"] || "",
  exam: row["Экзамен (балл, дата)"] || "",
  credit: cleanCell(row["Зачёт"] || ""),
  date: cleanCell(row["Дата зачёта"] || ""),
  grade: cleanCell(row["Итоговая оценка"] || ""),
}));

const curriculumMd = readText(curriculumPath);
const curriculumTables = parseTables(curriculumMd);
const curriculumModules = tableObjects(
  findTable(curriculumTables, (headers) => headers.includes("Модуль") && headers.includes("Название") && headers.includes("Оценивание")),
).map((row) => ({
  id: cleanCell(row["Модуль"] || ""),
  title: row["Название"] || "",
  assessment: row["Оценивание"] || "",
  effort: row["Оценка трудоёмкости"] || "",
}));

const assessmentBank = tableObjects(
  findTable(curriculumTables, (headers) => headers.includes("ID") && headers.includes("Тип") && headers.includes("Порог")),
).map((row) => ({
  id: cleanCell(row["ID"] || ""),
  module: cleanCell(row["Модуль"] || ""),
  type: cleanCell(row["Тип"] || ""),
  title: row["Название"] || "",
  threshold: cleanCell(row["Порог"] || ""),
  conditions: row["Допуск / условия"] || "",
}));

const readingPath = path.join(topicRoot, "learning", "reading.json");
let readingData = { read: {}, last: null };
if (fs.existsSync(readingPath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(readingPath, "utf8"));
    const rawRead = parsed && typeof parsed === "object" ? parsed.read : {};
    if (Array.isArray(rawRead)) {
      for (const id of rawRead) {
        if (typeof id === "string" && id.trim()) readingData.read[id.trim()] = true;
      }
    } else if (rawRead && typeof rawRead === "object") {
      for (const [id, value] of Object.entries(rawRead)) {
        readingData.read[id] = Boolean(value);
      }
    }
    if (parsed && typeof parsed === "object" && parsed.last && typeof parsed.last === "object") {
      const { id, title, url } = parsed.last;
      if (id && title && url) readingData.last = { id, title, url };
    }
  } catch (error) {
    throw new Error(`Не удалось разобрать ${path.relative(topicRoot, readingPath)}: ${error.message}`);
  }
}
fs.writeFileSync(
  path.join(bookRoot, "assets", "reading-state.js"),
  `window.BOOK_READING = ${JSON.stringify(readingData, null, 2)};\n`,
  "utf8",
);

const htmlFiles = [];
const walkHtml = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "assets" || entry.name === "tools") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full);
    else if (entry.isFile() && entry.name.endsWith(".html")) htmlFiles.push(full);
  }
};
walkHtml(bookRoot);

const chapters = [];
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const articleMatch = html.match(/<article class="chapter">([\s\S]*?)<\/article>/i);
  if (!articleMatch) continue;
  const relPath = path.relative(bookRoot, file).split(path.sep).join("/");
  const match = relPath.match(/^(m\d{2})\/(l\d{2})-[^/]+\.html$/i);
  if (!match) continue;
  const header = articleMatch[1].match(/<header class="chapter-header">[\s\S]*?<\/header>/i);
  const headerHtml = header ? header[0] : "";
  const label = (headerHtml.match(/<p class="eyebrow">([\s\S]*?)<\/p>/i) || [])[1] || "";
  const title = (headerHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "";
  chapters.push({
    id: `${match[1].toUpperCase()}.${match[2].toUpperCase()}`,
    label: label.replace(/<[^>]+>/g, "").trim(),
    title: title.replace(/<[^>]+>/g, "").trim(),
    url: relPath,
  });
}
chapters.sort((a, b) => a.url.localeCompare(b.url, "en"));
const chapterById = new Map(chapters.map((chapter) => [chapter.id, chapter]));

const lessonNotes = [];
if (fs.existsSync(lessonsDir)) {
  for (const name of fs.readdirSync(lessonsDir).filter((item) => item.endsWith(".md"))) {
    const content = readText(path.join(lessonsDir, name));
    const dateMatch = name.match(/^(\d{4}-\d{2}-\d{2})/);
    const date = dateMatch ? dateMatch[1] : "";
    const ids = new Set();
    const fromName = name.match(/m(\d{2})-l(\d{2})/i);
    if (fromName) {
      ids.add(`M${fromName[1]}.L${fromName[2]}`);
    } else {
      const moduleMatch = name.match(/(?:^|-)(m\d{2})(?:-|\.md$)/i);
      if (moduleMatch) ids.add(moduleMatch[1].toUpperCase());
    }
    const goalMatch = content.match(/\*\*Цель занятия:\*\*\s*(.+)/);
    const topicsMatch = content.match(/\*\*Модуль \/ темы:\*\*\s*(.+)/);
    const nextMatches = [...content.matchAll(/\*\*Следующий шаг:\*\*\s*(.+)/g)];
    const next = nextMatches.length ? nextMatches[nextMatches.length - 1][1].trim() : "";
    lessonNotes.push({
      date,
      file: name,
      ids: [...ids].sort(),
      topics: topicsMatch ? topicsMatch[1].trim() : "Занятие",
      goal: goalMatch ? goalMatch[1].trim() : "",
      next,
    });
  }
}
lessonNotes.sort((a, b) => b.date.localeCompare(a.date) || b.file.localeCompare(a.file, "en"));

const lessonDatesByLesson = new Map();
for (const note of lessonNotes) {
  for (const id of note.ids) {
    if (!lessonDatesByLesson.has(id)) lessonDatesByLesson.set(id, []);
    if (note.date && !lessonDatesByLesson.get(id).includes(note.date)) {
      lessonDatesByLesson.get(id).push(note.date);
    }
  }
}

/* -------------------------------- Подписи -------------------------------- */

const moduleStatusMap = {
  not_started: { label: "не начат", cls: "is-muted" },
  in_progress: { label: "в работе", cls: "is-progress" },
  awaiting_submission: { label: "ждёт сдачу", cls: "is-warn" },
  rework: { label: "на доработке", cls: "is-warn" },
  exam_ready: { label: "готов к экзамену", cls: "is-progress" },
  credited: { label: "зачтён", cls: "is-done" },
};

const taskStatusMap = {
  assigned: { label: "назначено", cls: "is-progress" },
  submitted: { label: "сдано", cls: "is-warn" },
  awaiting_defense: { label: "ждёт защиты", cls: "is-warn" },
  needs_rework: { label: "нужна доработка", cls: "is-danger" },
  passed: { label: "зачтено", cls: "is-done" },
  failed: { label: "не сдано", cls: "is-danger" },
};

const verdictMap = {
  passed: { label: "зачтено", cls: "is-done" },
  rework: { label: "доработка", cls: "is-warn" },
  failed: { label: "не сдано", cls: "is-danger" },
};

const reviewStatusMap = {
  ожидает: { label: "ожидает", cls: "is-progress" },
  просрочено: { label: "просрочено", cls: "is-danger" },
  повторено: { label: "повторено", cls: "is-done" },
  снято: { label: "снято", cls: "is-muted" },
};

const badge = (label, cls = "") => `<span class="status-badge ${cls}">${escapeHtml(label)}</span>`;

const moduleStatus = (raw) => {
  const key = cleanCell(raw).split(/\s+/)[0];
  return moduleStatusMap[key] || { label: key || "—", cls: "is-muted" };
};

const taskStatus = (raw) => {
  const key = cleanCell(raw);
  return taskStatusMap[key] || { label: key || "—", cls: "is-muted" };
};

const verdictStatus = (raw) => {
  const key = cleanCell(raw);
  return verdictMap[key] || { label: key || "—", cls: "is-muted" };
};

/* ------------------------------- Сайдбар ---------------------------------- */

const indexPath = path.join(bookRoot, "index.html");
let indexHtml = fs.readFileSync(indexPath, "utf8");
const asideRe = /<aside\b[^>]*class="sidebar"[^>]*>([\s\S]*?)<\/aside>/i;
const indexAsideMatch = indexHtml.match(asideRe);
if (!indexAsideMatch) throw new Error("В index.html не найден сайдбар .sidebar");

const iconSvg = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ""}</svg>`;

const refGridHtml = `        <div class="ref-grid" role="group" aria-label="Справочник и прогресс">
${refPages
  .map(
    (page) =>
      `          <a class="ref-tile" href="${page.file}" title="${escapeHtml(page.title)}" aria-label="${escapeHtml(page.title)}">${iconSvg(page.icon)}<span>${escapeHtml(page.label)}</span></a>`,
  )
  .join("\n")}
        </div>`;

let sourceInner = indexAsideMatch[1].replace(/\s*<div class="ref-grid"[\s\S]*?<\/div>\s*/i, "\n");
const navMatch = sourceInner.match(/<nav>([\s\S]*?)<\/nav>/i);
if (!navMatch) throw new Error("В сайдбаре index.html не найден <nav>");
sourceInner = sourceInner.replace(navMatch[0], `${refGridHtml}\n\n      ${navMatch[0]}`);

const updatedIndexHtml = indexHtml.replace(indexAsideMatch[0], indexAsideMatch[0].replace(indexAsideMatch[1], sourceInner));
if (updatedIndexHtml !== indexHtml) fs.writeFileSync(indexPath, updatedIndexHtml, "utf8");

const buildSidebar = (relPath) => {
  const depth = relPath.split("/").length - 1;
  const prefix = "../".repeat(depth);
  let inner = sourceInner;
  inner = inner.replace(/ class="([^"]*)"/g, (match, classes) => {
    const tokens = classes.split(/\s+/).filter((token) => token && token !== "is-active");
    return ` class="${tokens.join(" ")}"`;
  });
  inner = inner.replace(/\s+aria-current="page"/g, "");
  inner = inner.replace(/<a class="(nav-link|ref-tile)" href="([^"]+)"/g, (match, cls, href) => {
    const normalized = href.replace(/^\.\//, "");
    if (normalized === relPath) return `<a class="${cls} is-active" aria-current="page" href="${href}"`;
    return match;
  });
  inner = inner.replace(/ href="([^"]+)"/g, (match, href) => {
    if (/^(?:https?:|mailto:|tel:|#|data:)/i.test(href)) return match;
    if (href.startsWith("../../../../")) return ` href="${prefix}${href}"`;
    const clean = href.replace(/^(?:\.\.\/)+/, "").replace(/^\.\//, "");
    return ` href="${prefix}${clean}"`;
  });
  return `<aside class="sidebar" id="sidebar" aria-label="Оглавление учебника">${inner}</aside>`;
};

/* ------------------------------ Страницы ---------------------------------- */

const currentModuleId = cleanCell(getField(progressFields, "Текущий модуль")) || "—";
const currentModuleName =
  progressModules.find((row) => cleanCell(row["Модуль"]) === currentModuleId)?.["Название"] ||
  curriculumModules.find((row) => row.id === currentModuleId)?.title ||
  "";
const currentModuleStatus = moduleStatus(getField(progressFields, "Статус модуля"));

const pageShell = ({ relPath, title, eyebrow, heading, lede, metaHtml = "", content }) => {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
  <title>${escapeHtml(title)} — Учебник</title>
  <script src="assets/theme-init.js"></script>
  <link rel="stylesheet" href="assets/book.css">
  <link rel="stylesheet" href="assets/brutalist.css">
</head>
<body>
  <a class="skip-link" href="#content">К содержанию</a>

  <header class="mobile-bar">
    <button class="menu-button" type="button" data-menu-toggle aria-expanded="false" aria-controls="sidebar">
      <span aria-hidden="true">☰</span> Оглавление
    </button>
    <span class="mobile-bar-title">${escapeHtml(title)}</span>
  </header>

  <div class="layout">
    ${buildSidebar(relPath)}

    <div class="sidebar-backdrop" data-close-sidebar aria-hidden="true"></div>

    <main class="content" id="content">
      <div class="book-page dashboard">
        <header class="book-hero">
          <p class="eyebrow">${escapeHtml(eyebrow)}</p>
          <h1>${escapeHtml(heading)}</h1>
          <p class="lede">${lede}</p>
          <ul class="meta-row">
            <li class="meta-pill">Обновлено: ${escapeHtml(generatedAt)}</li>
            ${metaHtml}
          </ul>
        </header>

${content}

        <footer class="book-footer">
          <p>Учебник темы <code>${escapeHtml(slug)}</code>. Данные собраны из файлов школы на ${escapeHtml(generatedAt)}. Шрифты Medeo Sans и Medeo Mono — DNF Studio, лицензия SIL OFL 1.1.</p>
        </footer>
      </div>
    </main>
  </div>

  <script src="assets/reading-state.js"></script>
  <script src="assets/vendor/minisearch.js"></script>
  <script src="assets/search-index.js"></script>
  <script src="assets/book.js"></script>
</body>
</html>
`;
};

/* --- 1. Обзор ------------------------------------------------------------ */

const nextStep = getField(progressFields, "Следующий шаг");
const plan = getField(progressFields, "План следующей сессии");
const lastLesson = getField(progressFields, "Последнее занятие");

const activeTasksHtml = activeTasks.length
  ? `<ul class="task-list">
${activeTasks
  .map((task) => {
    const status = taskStatus(task["Статус"]);
    return `          <li class="task-item">
            <span class="task-id">${escapeHtml(cleanCell(task["ID"]))}</span>
            ${badge(status.label, status.cls)}
            <span class="dash-note">${escapeHtml(cleanCell(task["Тип"]))}${task["Комментарий"] ? ` · ${mdInline(task["Комментарий"])}` : ""}</span>
          </li>`;
  })
  .join("\n")}
        </ul>`
  : `<p class="empty-state">Активных оцениваемых заданий сейчас нет.</p>`;

const pendingReviews = reviewItems
  .filter((item) => item.status !== "снято" && item.nextDate)
  .sort((a, b) => a.nextDate.localeCompare(b.nextDate));
const nextReview = pendingReviews[0];
const nextReviewHtml = nextReview
  ? (() => {
      const due = nextReview.nextDate <= today;
      return `          <p class="next-step-text">${mdInline(nextReview.topic)}</p>
          <ul class="meta-row">
            <li class="meta-pill">${escapeHtml(nextReview.nextDate)}</li>
            ${nextReview.lesson ? `<li class="meta-pill">${escapeHtml(nextReview.lesson)}</li>` : ""}
            <li class="meta-pill">${due ? "пора повторить" : "запланировано"}</li>
          </ul>`;
    })()
  : `<p class="empty-state">В очереди повторения пока нет тем.</p>`;

const overviewContent = `<section class="dash-grid" aria-label="Сейчас">
        <article class="dash-card dash-card--wide">
          <p class="dash-label">Сейчас · ${escapeHtml(currentModuleId)}${currentModuleName ? ` · ${escapeHtml(currentModuleName)}` : ""}</p>
          <p class="next-step-text">${mdInline(nextStep || "Следующий шаг пока не задан.")}</p>
          <ul class="meta-row">
            <li class="meta-pill">Модуль: ${escapeHtml(currentModuleId)}</li>
            ${badge(currentModuleStatus.label, currentModuleStatus.cls)}
          </ul>
          ${lastLesson && lastLesson !== "—" ? `<p class="dash-note"><strong>Последнее занятие:</strong> ${mdInline(lastLesson)}</p>` : ""}
          <p class="dash-note"><strong>План следующей сессии:</strong> ${mdInline(plan || "—")}</p>
        </article>

        <article class="dash-card">
          <p class="dash-label">Продолжить чтение</p>
          <div class="continue-reading" data-continue-reading>
            <p class="dash-note">Последняя открытая глава появится здесь после чтения.</p>
          </div>
          <p class="dash-note">Локальная отметка браузера. <a href="index.html">Открыть оглавление учебника</a>.</p>
        </article>

        <article class="dash-card">
          <p class="dash-label">Активные задания</p>
          ${activeTasksHtml}
        </article>

        <article class="dash-card">
          <p class="dash-label">Ближайшее повторение</p>
          ${nextReviewHtml}
          <p class="dash-note"><a href="review.html">Вся очередь повторения →</a></p>
        </article>
      </section>`;

const overviewPage = pageShell({
  relPath: "progress.html",
  title: "Обзор обучения",
  eyebrow: "Справочник",
  heading: "Обзор обучения",
  lede: "Коротко о том, где ты сейчас и что делать дальше. Данные — снимок из файлов школы.",
  metaHtml: `<li class="meta-pill">Модуль ${escapeHtml(currentModuleId)}</li>`,
  content: overviewContent,
});

/* --- 2. Курс и главы ----------------------------------------------------- */

const progressModuleById = new Map(progressModules.map((row) => [cleanCell(row["Модуль"]), row]));
const creditByModule = new Map(credits.map((row) => [row.module, row]));
const bankByModule = new Map();
for (const work of assessmentBank) {
  if (!bankByModule.has(work.module)) bankByModule.set(work.module, []);
  bankByModule.get(work.module).push(work);
}

const moduleIds = [...new Set([
  ...curriculumModules.map((row) => row.id),
  ...progressModules.map((row) => cleanCell(row["Модуль"])),
].filter(Boolean))].sort();

const modulesHtml = moduleIds.length
  ? moduleIds
      .map((id) => {
        const progressRow = progressModuleById.get(id);
        const curriculumRow = curriculumModules.find((row) => row.id === id);
        const title = progressRow?.["Название"] || curriculumRow?.title || "";
        const credit = creditByModule.get(id);
        let status = moduleStatus(progressRow?.["Статус"] || "not_started");
        const creditNote = progressRow?.["Зачёт"] || "";
        if (/заверш[её]н/i.test(creditNote) && status.cls === "is-progress") {
          status = { label: "завершён", cls: "is-done" };
        }
        const works = bankByModule.get(id) || [];
        const requirements = works.length
          ? works
              .map((work) =>
                work.type === "DIAG"
                  ? `${work.id} · без оценки`
                  : `${work.id} · порог ${work.threshold || "—"}`,
              )
              .join(" · ")
          : curriculumRow?.assessment || "";
        const isCurrent = id === currentModuleId;
        const creditText =
          credit && credit.credit !== "—"
            ? `<div class="module-meta"><span>Зачёт: ${escapeHtml(credit.credit)}${credit.date ? ` · ${escapeHtml(credit.date)}` : ""}${credit.grade ? ` · оценка ${escapeHtml(credit.grade)}` : ""}</span></div>`
            : "";
        return `          <li class="module-row${isCurrent ? " is-current" : ""}">
            <span class="module-id">${escapeHtml(id)}</span>
            <div>
              <p class="module-title">${escapeHtml(title || "—")}</p>
              <div class="module-meta">
                ${requirements ? `<span><code>${escapeHtml(requirements)}</code></span>` : ""}
                ${curriculumRow?.effort ? `<span>${escapeHtml(curriculumRow.effort)}</span>` : ""}
              </div>
              ${creditText}
            </div>
            ${badge(status.label, status.cls)}
          </li>`;
      })
      .join("\n")
  : `          <li><p class="empty-state">Данные о модулях пока не найдены в curriculum/index.md и progress.md.</p></li>`;

const chaptersHtml = chapters.length
  ? chapters
      .map((chapter) => {
        const dates = lessonDatesByLesson.get(chapter.id) || [];
        const conducted = dates.length
          ? dates.map((date) => badge(`Занятие: ${date}`, "is-progress")).join(" ")
          : badge("Занятия ещё не было", "is-muted");
        return `          <li class="chapter-row">
            <div>
              <p class="chapter-row-title"><a href="${escapeHtml(chapter.url)}">${escapeHtml(chapter.label || chapter.id)} · ${escapeHtml(chapter.title)}</a></p>
              <div class="chapter-row-meta">
                <span>${escapeHtml(chapter.id)}</span>
                <span>${conducted}</span>
              </div>
            </div>
            <div class="chapter-row-status">
              <span class="status-badge is-muted" data-chapter-read="${escapeHtml(chapter.id)}">Не отмечено</span>
            </div>
          </li>`;
      })
      .join("\n")
  : `          <li><p class="empty-state">В учебнике пока нет глав.</p></li>`;

const courseContent = `<section class="dash-section" aria-labelledby="modules-title">
        <div class="dash-section-head">
          <h2 id="modules-title">Модули курса</h2>
          <span class="dash-count">${moduleIds.length} модулей</span>
        </div>
        <ul class="module-list">
${modulesHtml}
        </ul>
      </section>

      <section class="dash-section" aria-labelledby="chapters-title">
        <div class="dash-section-head">
          <h2 id="chapters-title">Главы учебника</h2>
          <span class="dash-count">${chapters.length} глав</span>
        </div>
        <p class="dash-note">«Прочитано» — отметка из браузера или файла <code>learning/reading.json</code>. «Занятие» — дата из конспекта занятия; это не оценка. <button type="button" class="read-export" data-save-reading>Сохранить в файл</button> <button type="button" class="read-export" data-export-reading>Скачать</button></p>
        <p class="read-marker-status" data-reading-status aria-live="polite"></p>
        <ul class="chapter-list">
${chaptersHtml}
        </ul>
      </section>`;

const coursePage = pageShell({
  relPath: "course.html",
  title: "Курс и главы",
  eyebrow: "Справочник",
  heading: "Курс и главы",
  lede: "Модули, требования для зачёта и главы учебника с локальными отметками чтения.",
  content: courseContent,
});

/* --- 3. Дневник успеваемости -------------------------------------------- */

const attemptsHtml = attempts.length
  ? `<div class="table-wrap">
          <table>
            <thead>
              <tr><th>Дата</th><th>ID</th><th>Модуль</th><th>Тип</th><th>Попытка</th><th>Балл</th><th>Оценка</th><th>Вердикт</th><th>Крит. ошибки</th><th>Протокол</th></tr>
            </thead>
            <tbody>
${attempts
  .map((attempt) => {
    const verdict = verdictStatus(attempt.verdict);
    return `              <tr>
                <td>${escapeHtml(attempt.date || "—")}</td>
                <td><code>${escapeHtml(attempt.id || "—")}</code></td>
                <td>${escapeHtml(attempt.module || "—")}</td>
                <td>${escapeHtml(attempt.type || "—")}</td>
                <td>${escapeHtml(attempt.attempt || "—")}</td>
                <td>${escapeHtml(attempt.score || "—")}</td>
                <td>${escapeHtml(attempt.grade || "—")}</td>
                <td>${badge(verdict.label, verdict.cls)}</td>
                <td>${escapeHtml(attempt.critical || "—")}</td>
                <td>${attempt.protocol && attempt.protocol !== "—" ? `<code>${escapeHtml(attempt.protocol)}</code>` : "—"}</td>
              </tr>`;
  })
  .join("\n")}
            </tbody>
          </table>
        </div>`
  : (() => {
      const firstWorks = assessmentBank.filter((work) => work.module === currentModuleId && work.type !== "DIAG");
      const list = firstWorks.length
        ? `<ul class="task-list">${firstWorks
            .map((work) => `<li class="task-item"><span class="task-id">${escapeHtml(work.id)}</span> ${badge(`${work.type} · порог ${work.threshold || "—"}`, "is-muted")} <span class="task-comment">${escapeHtml(work.title)}</span></li>`)
            .join("")}</ul>`
        : "";
      return `<div class="empty-state"><p><strong>Оценок пока нет.</strong> Оценки ставит только экзаменатор за оцениваемые работы (<code>PROJ</code>, <code>TEST</code>, <code>EXAM</code>); уроки и формирующие проверки не оцениваются.</p>${list ? `<p>Оцениваемые работы текущего модуля ${escapeHtml(currentModuleId)}:</p>${list}` : ""}</div>`;
    })();

const creditsHtml = credits.length
  ? `<div class="table-wrap">
          <table>
            <thead><tr><th>Модуль</th><th>Обязательные работы</th><th>Экзамен</th><th>Зачёт</th><th>Дата зачёта</th><th>Итоговая оценка</th></tr></thead>
            <tbody>
${credits
  .map(
    (credit) => `              <tr>
                <td>${escapeHtml(credit.module || "—")}</td>
                <td>${escapeHtml(credit.works || "—")}</td>
                <td>${escapeHtml(credit.exam || "—")}</td>
                <td>${escapeHtml(credit.credit || "—")}</td>
                <td>${escapeHtml(credit.date || "—")}</td>
                <td>${escapeHtml(credit.grade || "—")}</td>
              </tr>`,
  )
  .join("\n")}
            </tbody>
          </table>
        </div>`
  : `<p class="empty-state">Зачётов пока нет. Зачёт модуля фиксирует экзаменатор после всех обязательных работ и сдачи экзамена; уроки и проверки понимания в зачёт не входят.</p>`;

const workStatus = (work) => {
  const latest = [...attempts].reverse().find((attempt) => attempt.id === work.id);
  if (latest) {
    const verdict = verdictStatus(latest.verdict);
    const score = latest.score ? ` · ${latest.score} б.` : "";
    return badge(`${verdict.label}${score}`, verdict.cls);
  }
  const active = activeTasks.find((task) => cleanCell(task["ID"]) === work.id);
  if (active) {
    const status = taskStatus(active["Статус"]);
    return badge(status.label, status.cls);
  }
  return badge(work.type === "DIAG" ? "диагностика" : "не оценивалось", "is-muted");
};

const currentWorks = assessmentBank.filter((work) => work.module === currentModuleId);
const currentWorksHtml = currentWorks.length
  ? `<ul class="task-list">${currentWorks
      .map(
        (work) => `<li class="task-item">
          <span class="task-id">${escapeHtml(work.id)}</span>
          ${workStatus(work)}
          <span class="task-comment">${escapeHtml(work.type)} · ${escapeHtml(work.title)}${work.type !== "DIAG" && work.threshold ? ` · порог ${escapeHtml(work.threshold)}` : ""}</span>
        </li>`,
      )
      .join("")}</ul>`
  : `<p class="empty-state">Для текущего модуля оцениваемые работы не найдены.</p>`;

const allWorksTable = assessmentBank.length
  ? `<details class="assessment-all">
          <summary>Все оцениваемые работы курса (${assessmentBank.length})</summary>
          <div class="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Модуль</th><th>Тип</th><th>Название</th><th>Порог</th><th>Статус</th></tr></thead>
              <tbody>
${assessmentBank
  .map(
    (work) => `                <tr>
                  <td><code>${escapeHtml(work.id)}</code></td>
                  <td>${escapeHtml(work.module)}</td>
                  <td>${escapeHtml(work.type)}</td>
                  <td>${escapeHtml(work.title)}</td>
                  <td>${work.type === "DIAG" ? "без оценки" : escapeHtml(work.threshold || "—")}</td>
                  <td>${workStatus(work)}</td>
                </tr>`,
  )
  .join("\n")}
              </tbody>
            </table>
          </div>
        </details>`
  : "";

const gradesContent = `<p class="dash-note">Оценки выставляет только экзаменатор за оцениваемые работы (<code>PROJ</code>, <code>TEST</code>, <code>EXAM</code>). Уроки и формирующие проверки не оцениваются и в дневник не попадают.</p>

      <section class="dash-section" aria-labelledby="attempts-title">
        <div class="dash-section-head">
          <h2 id="attempts-title">Оценки и попытки</h2>
          <span class="dash-count">${attempts.length ? `${attempts.length} записей` : "пока пусто"}</span>
        </div>
        ${attemptsHtml}
      </section>

      <section class="dash-section" aria-labelledby="credits-title">
        <div class="dash-section-head">
          <h2 id="credits-title">Зачёты по модулям</h2>
        </div>
        ${creditsHtml}
      </section>

      <section class="dash-section" aria-labelledby="works-title">
        <div class="dash-section-head">
          <h2 id="works-title">Оцениваемые работы</h2>
          <span class="dash-count">модуль ${escapeHtml(currentModuleId)}</span>
        </div>
        ${currentWorksHtml}
        ${allWorksTable}
      </section>`;

const gradesPage = pageShell({
  relPath: "grades.html",
  title: "Дневник успеваемости",
  eyebrow: "Справочник",
  heading: "Дневник успеваемости",
  lede: "Официальные оценки, попытки и зачёты из зачётной книжки. Только оцениваемые работы, без оценок за уроки.",
  metaHtml: `<li class="meta-pill">${attempts.length} попыток</li>`,
  content: gradesContent,
});

/* --- 4. Журнал занятий --------------------------------------------------- */

const journalHtml = lessonNotes.length
  ? `<ol class="journal-stepper">
${lessonNotes
  .map((note) => {
    const linkedChapter = note.ids.map((id) => chapterById.get(id)).find(Boolean);
    const badges = note.ids
      .map((id) =>
        linkedChapter && linkedChapter.id === id
          ? `<a href="${escapeHtml(linkedChapter.url)}">${badge(id, "is-progress")}</a>`
          : badge(id, "is-muted"),
      )
      .join(" ");
    return `        <li class="journal-step">
          <div class="journal-step-marker" aria-hidden="true"><span class="journal-step-dot"></span></div>
          <article class="journal-step-card">
            <p class="journal-step-date">${escapeHtml(note.date || "—")}</p>
            <div class="journal-step-badges">${badges || badge("занятие", "is-muted")}</div>
            <h2 class="journal-step-title">${mdInline(note.topics || "Занятие")}</h2>
            ${note.goal ? `<p class="journal-step-goal">${mdInline(note.goal)}</p>` : ""}
            ${note.next ? `<p class="journal-step-next"><strong>Следующий шаг:</strong> ${mdInline(note.next)}</p>` : ""}
          </article>
        </li>`;
  })
  .join("\n")}
      </ol>
      <p class="journal-note">Журнал собран из конспектов занятий в <code>learning/lessons</code>. Внутренние заметки преподавателя сюда не попадают. Свежие занятия — слева.</p>`
  : `<p class="empty-state">Занятий пока не было — конспектов в <code>learning/lessons</code> ещё нет.</p>`;

const journalPage = pageShell({
  relPath: "journal.html",
  title: "Журнал занятий",
  eyebrow: "Справочник",
  heading: "Журнал занятий",
  lede: "Хронология проведённых занятий: дата, тема, цель и следующий шаг.",
  metaHtml: `<li class="meta-pill">${lessonNotes.length} занятий</li>`,
  content: `<section class="dash-section" aria-label="Занятия">
        ${journalHtml}
      </section>`,
});

/* --- 5. Повторение ------------------------------------------------------- */

const sortedReviews = [...reviewItems].sort((a, b) => {
  if (a.status === "снято" && b.status !== "снято") return 1;
  if (b.status === "снято" && a.status !== "снято") return -1;
  return (a.nextDate || "9999").localeCompare(b.nextDate || "9999");
});

const reviewHtml = sortedReviews.length
  ? `<div class="review-list">
${sortedReviews
  .map((item) => {
    const due = item.status !== "снято" && item.nextDate && item.nextDate <= today;
    const statusInfo = reviewStatusMap[item.status] || { label: item.status || "—", cls: "is-muted" };
    const chapterMatch = item.lesson.match(/M\d{2}\.L\d{2}/i);
    const chapter = chapterMatch ? chapterById.get(chapterMatch[0].toUpperCase()) : null;
    return `          <article class="review-item${due ? " is-due" : ""}">
            <div class="review-head">
              <h2 class="review-title">${mdInline(item.topic || "—")}</h2>
              ${badge(due && item.status !== "просрочено" ? "пора повторить" : statusInfo.label, due ? "is-warn" : statusInfo.cls)}
            </div>
            <div class="review-meta">
              ${item.lesson ? `<span>${escapeHtml(item.lesson)}</span>` : ""}
              ${item.nextDate ? `<span>Следующее: ${escapeHtml(item.nextDate)}</span>` : ""}
              ${item.interval ? `<span>Интервал: ${escapeHtml(item.interval)} дн.</span>` : ""}
              ${chapter ? `<span><a href="${escapeHtml(chapter.url)}">Глава ${escapeHtml(chapter.id)} →</a></span>` : ""}
            </div>
            ${item.result && item.result !== "—" ? `<p class="review-result"><strong>Последний результат:</strong> ${mdInline(item.result)}</p>` : ""}
            ${item.comment && item.comment !== "—" ? `<p class="dash-note">${mdInline(item.comment)}</p>` : ""}
          </article>`;
  })
  .join("\n")}
        </div>
        <p class="dash-note">Повторение — формирующая проверка в начале занятия, а не оценка в дневнике.</p>`
  : `<p class="empty-state">Очередь повторения пока пуста.</p>`;

const reviewPage = pageShell({
  relPath: "review.html",
  title: "Повторение",
  eyebrow: "Справочник",
  heading: "Повторение",
  lede: "Темы для интервального повторения: что уже пора спросить и когда вернуться к остальным.",
  metaHtml: `<li class="meta-pill">${sortedReviews.length} тем</li>`,
  content: `<section class="dash-section" aria-label="Очередь повторения">
        ${reviewHtml}
      </section>`,
});

const outputs = [
  ["progress.html", overviewPage],
  ["course.html", coursePage],
  ["grades.html", gradesPage],
  ["journal.html", journalPage],
  ["review.html", reviewPage],
];

for (const [name, html] of outputs) {
  fs.writeFileSync(path.join(bookRoot, name), html, "utf8");
}

/* --- Синхронизируем сайдбар (с сеткой-справочником) на всех страницах --- */

const currentHtmlFiles = [];
walkHtml(bookRoot);
for (const file of htmlFiles) currentHtmlFiles.push(file);

for (const file of currentHtmlFiles) {
  const relPath = path.relative(bookRoot, file).split(path.sep).join("/");
  let html = fs.readFileSync(file, "utf8");
  const match = html.match(asideRe);
  if (!match) continue;
  const sidebar = buildSidebar(relPath);
  let nextHtml = html.replace(match[0], sidebar);
  if (!nextHtml.includes("assets/vendor/minisearch.js")) {
    const depth = relPath.split("/").length - 1;
    const prefix = "../".repeat(depth);
    const searchTag = `<script src="${prefix}assets/search-index.js"></script>`;
    if (nextHtml.includes(searchTag)) {
      nextHtml = nextHtml.replace(
        searchTag,
        `<script src="${prefix}assets/vendor/minisearch.js"></script>\n  ${searchTag}`,
      );
    }
  }
  if (!nextHtml.includes('rel="icon"')) {
    const depth = relPath.split("/").length - 1;
    const prefix = "../".repeat(depth);
    nextHtml = nextHtml.replace(
      /(<meta name="color-scheme" content="light dark">)/,
      `$1\n  <link rel="icon" type="image/svg+xml" href="${prefix}assets/favicon.svg">`,
    );
  }
  if (!nextHtml.includes("assets/reading-state.js")) {
    const depth = relPath.split("/").length - 1;
    const prefix = "../".repeat(depth);
    const bookTag = `<script src="${prefix}assets/book.js"></script>`;
    if (nextHtml.includes(bookTag)) {
      nextHtml = nextHtml.replace(
        bookTag,
        `<script src="${prefix}assets/reading-state.js"></script>\n  ${bookTag}`,
      );
    }
  }
  if (nextHtml !== html) fs.writeFileSync(file, nextHtml, "utf8");
}

console.log(
  `dashboard: ${outputs.length} pages, ${chapters.length} chapters, ${attempts.length} attempts, ${lessonNotes.length} lessons -> ${path.relative(process.cwd(), bookRoot)}`,
);
