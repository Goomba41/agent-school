import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildManifest, escapeHtml, readText } from "./lib/manifest.mjs";
import { createShell } from "./lib/shell.mjs";
import { stampBookAssets } from "./lib/cache-bust.mjs";

const bookRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = buildManifest(bookRoot);
const { config } = manifest;
const { renderShell } = createShell({ manifest, bookRoot });

const ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  laquo: "«",
  raquo: "»",
  hellip: "…",
  copy: "©",
};

const decode = (text) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      return String.fromCodePoint(parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith("#")) {
      return String.fromCodePoint(parseInt(entity.slice(1), 10));
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });

const stripHtml = (html) =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();

const extractDefinitions = (html, file) => {
  const defs = [];
  const openRe = /<div\b[^>]*class="[^"]*\bcallout--definition\b[^"]*"[^>]*>/gi;
  let match;

  while ((match = openRe.exec(html))) {
    const openTag = match[0];
    const openEnd = match.index + openTag.length;
    let depth = 1;
    let closeStart = html.length;
    const tagRe = /<div\b|<\/div>/gi;
    tagRe.lastIndex = openEnd;
    let tag;
    while ((tag = tagRe.exec(html))) {
      if (tag[0].toLowerCase().startsWith("</")) depth -= 1;
      else depth += 1;
      if (depth === 0) {
        closeStart = tag.index;
        break;
      }
    }

    const inner = html.slice(openEnd, closeStart);
    const idMatch = openTag.match(/\bid="([^"]+)"/i);
    const termMatch = inner.match(/<p class="term">([\s\S]*?)<\/p>/i);
    if (!termMatch) {
      openRe.lastIndex = closeStart;
      continue;
    }

    const termHtml = termMatch[1];
    const termEnMatch = termHtml.match(/<span class="term-en">([\s\S]*?)<\/span>/i);
    const termEn = termEnMatch ? stripHtml(termEnMatch[1]) : "";
    const term = stripHtml(termHtml.replace(/<span class="term-en">[\s\S]*?<\/span>/i, "")).trim();

    const defHtml = inner
      .replace(/<p class="callout-label">[\s\S]*?<\/p>/i, "")
      .replace(/<p class="term">[\s\S]*?<\/p>/i, "");
    const definition = stripHtml(defHtml);

    if (!idMatch) {
      throw new Error(
        `Определение «${term}» в ${path.relative(bookRoot, file)} без id="term-…". Добавьте стабильный якорь.`,
      );
    }

    defs.push({ id: idMatch[1], term, termEn, definition, file });
    openRe.lastIndex = closeStart;
  }

  return defs;
};

const entries = [];

for (const chapter of manifest.chapters) {
  const file = path.join(bookRoot, chapter.htmlRel);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, "utf8");
  const articleMatch = html.match(/<article class="chapter">([\s\S]*?)<\/article>/i);
  if (!articleMatch) continue;
  const articleHeader = articleMatch[1].match(/<header class="chapter-header">[\s\S]*?<\/header>/i);
  const header = articleHeader ? articleHeader[0] : "";
  const label = stripHtml((header.match(/<p class="eyebrow">([\s\S]*?)<\/p>/i) || [])[1] || "");
  const title = stripHtml((header.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "");

  for (const def of extractDefinitions(articleMatch[1], file)) {
    entries.push({
      ...def,
      chapterLabel: label,
      chapterTitle: title,
      chapterUrl: chapter.htmlRel,
    });
  }
}

const seenIds = new Map();
for (const entry of entries) {
  if (seenIds.has(entry.id)) {
    throw new Error(`Дублирующийся id определения: ${entry.id} (${entry.file})`);
  }
  seenIds.set(entry.id, entry.file);
}

entries.sort((a, b) => a.term.localeCompare(b.term, "ru", { sensitivity: "base" }));

const groups = [];
for (const entry of entries) {
  const letter = entry.term.trim().charAt(0).toUpperCase() || "#";
  let group = groups.find((item) => item.letter === letter);
  if (!group) {
    group = { letter, entries: [] };
    groups.push(group);
  }
  group.entries.push(entry);
}

const indexHtml = groups
  .map(
    (group) =>
      `<a href="#letter-${escapeHtml(group.letter.toLowerCase())}">${escapeHtml(group.letter)}</a>`,
  )
  .join("");

const groupsHtml = groups
  .map((group) => {
    const items = group.entries
      .map((entry) => {
        const source = `${entry.chapterLabel}${entry.chapterTitle ? ` · ${entry.chapterTitle}` : ""}`;
        const href = `${entry.chapterUrl}#${entry.id}`;
        const en = entry.termEn ? ` <span class="glossary-term-en">${escapeHtml(entry.termEn)}</span>` : "";
        return `        <article class="glossary-entry" id="${escapeHtml(entry.id)}">
          <h3 class="glossary-term"><a href="${escapeHtml(href)}">${escapeHtml(entry.term)}</a>${en}</h3>
          <p class="glossary-def">${escapeHtml(entry.definition)}</p>
          <p class="glossary-source">Глава: <a href="${escapeHtml(href)}">${escapeHtml(source)}</a></p>
        </article>`;
      })
      .join("\n");

    return `      <section class="glossary-group" aria-label="Буква ${escapeHtml(group.letter)}">
        <h2 class="glossary-letter" id="letter-${escapeHtml(group.letter.toLowerCase())}">${escapeHtml(group.letter)}</h2>
        <div class="glossary-entries">
${items}
        </div>
      </section>`;
  })
  .join("\n");

const content = `
        <p class="glossary-summary">Терминов в глоссарии: ${entries.length}</p>
        <nav class="glossary-index" aria-label="Перейти к букве">${indexHtml}</nav>
        <div class="glossary-list">
${groupsHtml}
        </div>
`;

const fragmentPath = path.join(bookRoot, "content", "glossary.html");
let fragment = readText(fragmentPath);
if (!fragment) throw new Error("Не найден content/glossary.html");
const startMarker = "<!-- GLOSSARY:START -->";
const endMarker = "<!-- GLOSSARY:END -->";
const start = fragment.indexOf(startMarker);
const end = fragment.indexOf(endMarker);
if (start === -1 || end === -1 || end < start) {
  throw new Error("В content/glossary.html не найдены маркеры GLOSSARY:START/END");
}
fragment = `${fragment.slice(0, start + startMarker.length)}${content}${fragment.slice(end)}`;

const glossaryPath = path.join(bookRoot, "glossary.html");
const glossaryTitle = config.glossaryPageTitle || `Глоссарий терминов — ${config.shortTitle}`;
const page = renderShell({
  relPath: "glossary.html",
  title: glossaryTitle,
  mobileTitle: "Глоссарий терминов",
  content: fragment,
  containerClass: "book-page",
  footer: config.footer,
});
fs.writeFileSync(glossaryPath, page, "utf8");
stampBookAssets(bookRoot);

console.log(
  `glossary: ${entries.length} terms, ${groups.length} letters -> ${path.relative(process.cwd(), glossaryPath)}`,
);
