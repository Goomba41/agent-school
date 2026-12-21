import fs from "node:fs";
import path from "node:path";
import { parseFrontMatter } from "./frontmatter.mjs";

export { parseFrontMatter } from "./frontmatter.mjs";

export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const readText = (file, fallback = "") =>
  fs.existsSync(file) ? fs.readFileSync(file, "utf8") : fallback;

export const listMarkdownFiles = (dir) => {
  const result = [];
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...listMarkdownFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".md")) result.push(full);
  }
  return result.sort();
};

const splitRow = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

export const parseMarkdownTables = (markdown) => {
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
      const headers = splitRow(line).map((cell) => cell.replace(/`/g, "").trim());
      const rows = [];
      index += 2;
      while (index < lines.length && lines[index].includes("|")) {
        rows.push(splitRow(lines[index]));
        index += 1;
      }
      tables.push({ section, headers, rows });
      continue;
    }
    index += 1;
  }
  return tables;
};

export const tableObjects = (table) => {
  if (!table) return [];
  return table.rows.map((row) => {
    const object = {};
    table.headers.forEach((header, cellIndex) => {
      object[header] = row[cellIndex] ?? "";
    });
    return object;
  });
};

export function loadBookConfig(bookRoot) {
  const configPath = path.join(bookRoot, "book-config.json");
  if (!fs.existsSync(configPath)) {
    throw new Error(`Не найден ${path.relative(process.cwd(), configPath)}`);
  }
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const required = ["slug", "brandMark", "shortTitle", "subtitle", "hubHref"];
  for (const field of required) {
    if (!config[field] || String(config[field]).includes("{{")) {
      throw new Error(`book-config.json: не заполнено поле ${field}`);
    }
  }
  config.footer = config.footer || "";
  config.index = config.index || {};
  config.moduleLabels = config.moduleLabels || {};
  config.moduleSections = config.moduleSections || {};
  return config;
}

function parseCurriculum(topicRoot) {
  const curriculumDir = path.join(topicRoot, "curriculum");
  const indexMd = readText(path.join(curriculumDir, "index.md"));
  const moduleTitles = new Map();
  for (const table of parseMarkdownTables(indexMd)) {
    if (!table.headers.includes("Модуль") || !table.headers.includes("Название")) continue;
    for (const row of tableObjects(table)) {
      const id = String(row["Модуль"] || "").replace(/`/g, "").trim();
      if (/^M\d{2}$/.test(id)) {
        moduleTitles.set(id, String(row["Название"] || "").trim());
      }
    }
  }

  const lessons = [];
  const modulesDir = path.join(curriculumDir, "modules");
  if (fs.existsSync(modulesDir)) {
    for (const name of fs.readdirSync(modulesDir).filter((item) => item.endsWith(".md")).sort()) {
      const markdown = readText(path.join(modulesDir, name));
      const fileMatch = name.match(/^(M\d{2})/i);
      const headingMatch = markdown.match(/^#\s+(M\d{2})\s+[—–-]\s+(.+)$/m);
      if (fileMatch && headingMatch && !moduleTitles.has(fileMatch[1].toUpperCase())) {
        moduleTitles.set(fileMatch[1].toUpperCase(), headingMatch[2].trim());
      }
      for (const table of parseMarkdownTables(markdown)) {
        if (!table.headers.includes("Урок") || !table.headers.includes("Тема")) continue;
        for (const row of tableObjects(table)) {
          const id = String(row["Урок"] || "").replace(/`/g, "").trim();
          const match = id.match(/^M(\d{2})\.L(\d{2})$/i);
          if (!match) continue;
          lessons.push({
            id: `M${match[1]}.L${match[2]}`,
            module: `M${match[1]}`,
            lesson: `L${match[2]}`,
            title: String(row["Тема"] || "").trim(),
            goal: String(row["Цель"] || "").trim(),
          });
        }
      }
    }
  }

  return { moduleTitles, lessons };
}

export function buildManifest(bookRoot) {
  const config = loadBookConfig(bookRoot);
  const topicRoot = path.resolve(bookRoot, "..", "..");
  const srcDir = path.join(bookRoot, "src");
  const curriculum = parseCurriculum(topicRoot);

  const actual = [];
  for (const file of listMarkdownFiles(srcDir)) {
    const srcRel = path.relative(bookRoot, file).split(path.sep).join("/");
    const inSrc = srcRel.replace(/^src\//, "");
    const match = inSrc.match(/^(m\d{2})\/(?:l(\d{2})-)?/i);
    if (!match) {
      throw new Error(`${srcRel}: путь должен иметь вид src/mXX/lYY-слаг.md или src/mXX/слаг.md`);
    }
    const module = match[1].toUpperCase();
    const lesson = match[2] ? `L${match[2].toUpperCase()}` : null;
    const id = lesson ? `${module}.${lesson}` : module;
    const source = fs.readFileSync(file, "utf8");
    let parsed;
    try {
      parsed = parseFrontMatter(source);
    } catch (error) {
      throw new Error(`${srcRel}: ${error.message}`);
    }
    const { meta } = parsed;
    const metaItems = Array.isArray(meta.meta) ? meta.meta : meta.meta ? [meta.meta] : [];
    const cardMeta = meta.card_meta
      ? Array.isArray(meta.card_meta)
        ? meta.card_meta
        : [meta.card_meta]
      : metaItems.filter((item) => !/^M\d{2}(?:\.L\d{2})?$/.test(String(item).trim()));
    const htmlRel = inSrc.replace(/\.md$/, ".html");
    actual.push({
      id,
      module,
      lesson,
      planned: false,
      srcRel,
      htmlRel,
      title: meta.title || id,
      navTitle: meta.nav_title || meta.title || id,
      eyebrow: meta.eyebrow || "",
      lede: meta.lede || "",
      summary: meta.summary || meta.lede || "",
      pageTitle: meta.page_title || meta.title || id,
      mobileTitle: meta.mobile_title || meta.title || id,
      metaItems,
      cardMeta,
    });
  }

  const actualById = new Map(actual.map((chapter) => [chapter.id, chapter]));
  const actualLessonModules = new Set(actual.filter((item) => item.lesson).map((item) => item.module));
  const moduleIds = [...new Set(actual.map((item) => item.module))].sort();

  const modules = [];
  const entries = [];
  for (const moduleId of moduleIds) {
    const moduleActual = actual.filter((item) => item.module === moduleId);
    const baseEntries = [
      ...moduleActual.filter((item) => !item.lesson),
      ...moduleActual.filter((item) => item.lesson).sort((a, b) => a.lesson.localeCompare(b.lesson)),
    ];
    const planned = [];
    if (actualLessonModules.has(moduleId)) {
      for (const row of curriculum.lessons) {
        if (row.module !== moduleId || actualById.has(row.id)) continue;
        planned.push({
          id: row.id,
          module: row.module,
          lesson: row.lesson,
          planned: true,
          srcRel: "",
          htmlRel: "",
          title: row.title || row.id,
          navTitle: row.title || row.id,
          eyebrow: "",
          lede: row.goal || "",
          summary: row.goal || "",
          pageTitle: row.title || row.id,
          mobileTitle: row.title || row.id,
          metaItems: [],
          cardMeta: [],
        });
      }
    }
    const lessonEntries = (lessonEntriesList) =>
      [...lessonEntriesList].sort((a, b) => (a.lesson || "").localeCompare(b.lesson || ""));
    const moduleEntries = [
      ...baseEntries.filter((item) => !item.lesson),
      ...lessonEntries([...baseEntries.filter((item) => item.lesson), ...planned]),
    ];
    const curriculumTitle = curriculum.moduleTitles.get(moduleId) || "";
    const fallbackLabel = curriculumTitle ? `${moduleId} · ${curriculumTitle}` : moduleId;
    const navLabel = config.moduleLabels[moduleId] || fallbackLabel;
    const sectionLabel = config.moduleSections[moduleId] || fallbackLabel;
    modules.push({
      id: moduleId,
      title: curriculumTitle,
      navLabel,
      sectionLabel,
      entries: moduleEntries,
      actualCount: moduleEntries.filter((item) => !item.planned).length,
    });
    entries.push(...moduleEntries);
  }

  const chapters = entries.filter((item) => !item.planned);
  const chapterById = new Map(chapters.map((item) => [item.id, item]));
  const entryById = new Map(entries.map((item) => [item.id, item]));

  const navFor = (chapter) => {
    const index = entries.findIndex((item) => item.id === chapter.id);
    const prev = entries.slice(0, index).reverse().find((item) => !item.planned) || null;
    const next = index >= 0 ? entries[index + 1] || null : null;
    return { prev, next };
  };

  return {
    bookRoot,
    topicRoot,
    config,
    modules,
    entries,
    chapters,
    chapterById,
    entryById,
    curriculumModules: [...curriculum.moduleTitles.entries()].map(([id, title]) => ({ id, title })),
    navFor,
  };
}
