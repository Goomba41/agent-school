import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MiniSearch from "./vendor/minisearch.mjs";
import { extractDefinitions } from "./lib/definitions.mjs";
import { stampBookAssets } from "./lib/cache-bust.mjs";

const bookRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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

const BLOCK_TAGS =
  /<\/?(?:p|div|li|ul|ol|h[1-6]|tr|td|th|table|thead|tbody|blockquote|pre|summary|details|section|article|header|footer|figure|figcaption|br|hr)[^>]*>/gi;

const stripHtml = (html) =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(BLOCK_TAGS, " ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();

const walk = (dir) => {
  const result = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "assets" || entry.name === "tools") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...walk(full));
    else if (entry.isFile() && entry.name.endsWith(".html") && entry.name !== "index.html") {
      result.push(full);
    }
  }
  return result;
};

const toPosix = (file) => path.relative(bookRoot, file).split(path.sep).join("/");

const definitions = {};
const chapters = walk(bookRoot)
  .map((file) => {
    const html = fs.readFileSync(file, "utf8");
    const articleMatch = html.match(/<article class="chapter">([\s\S]*?)<\/article>/i);
    if (!articleMatch) return null;
    const headerHtml = (articleMatch[1].match(/<header class="chapter-header">[\s\S]*?<\/header>/i) || [])[0] || "";
    const article = articleMatch[1].replace(
      /<header class="chapter-header">[\s\S]*?<\/header>/i,
      "",
    );
    const label = stripHtml((headerHtml.match(/<p class="eyebrow">([\s\S]*?)<\/p>/i) || [])[1] || "");
    const title = stripHtml((headerHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "");
    const lede = stripHtml((headerHtml.match(/<p class="lede">([\s\S]*?)<\/p>/i) || [])[1] || "");
    const url = toPosix(file);
    for (const def of extractDefinitions(articleMatch[1], path.relative(bookRoot, file))) {
      definitions[`${url}#${def.id}`] = {
        id: def.id,
        term: def.term,
        termEn: def.termEn,
        definition: def.definition,
        bodyHtml: def.bodyHtml,
        chapterUrl: url,
        chapterLabel: label,
        chapterTitle: title,
      };
    }

    const headings = [...article.matchAll(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi)];
    const sections = [];

    const firstStart = headings.length ? headings[0].index : article.length;
    const introText = stripHtml(article.slice(0, firstStart));
    if (introText) {
      sections.push({ id: "", title: title || "Начало главы", text: introText });
    }

    headings.forEach((heading, index) => {
      const attrs = heading[1] || "";
      const idMatch = attrs.match(/id="([^"]+)"/i);
      const id = idMatch ? idMatch[1] : `section-${index + 1}`;
      const headingTitle = stripHtml(heading[2]);
      const start = heading.index + heading[0].length;
      const end = index + 1 < headings.length ? headings[index + 1].index : article.length;
      const text = stripHtml(article.slice(start, end));
      if (text) sections.push({ id, title: headingTitle, text });
    });

    return { url, label, title, lede, sections };
  })
  .filter(Boolean)
  .sort((a, b) => a.url.localeCompare(b.url, "en"));

const tokenize = (text) => text.split(/[\s\p{P}\p{S}]+/u).filter(Boolean);
const processTerm = (term) => term.toLowerCase().replace(/ё/g, "е");

const miniOptions = {
  idField: "id",
  fields: ["sectionTitle", "chapterTitle", "chapterLabel", "text"],
  storeFields: ["chapterUrl", "chapterLabel", "chapterTitle", "sectionId", "sectionTitle"],
  tokenize,
  processTerm,
};

const mini = new MiniSearch(miniOptions);
const miniDocs = [];
for (const chapter of chapters) {
  for (const section of chapter.sections) {
    miniDocs.push({
      id: `${chapter.url}#${section.id || "intro"}`,
      chapterUrl: chapter.url,
      chapterLabel: chapter.label,
      chapterTitle: chapter.title,
      sectionId: section.id || "",
      sectionTitle: section.title || chapter.title,
      text: section.text,
    });
  }
}
mini.addAll(miniDocs);

const out = path.join(bookRoot, "assets", "search-index.js");
const fallbackJson = JSON.stringify(chapters);
const miniJson = JSON.stringify(mini);
const popoversJson = JSON.stringify({ definitions });
fs.writeFileSync(
  out,
  `window.BOOK_SEARCH_INDEX = ${fallbackJson};\nwindow.BOOK_SEARCH_MINI = ${JSON.stringify(miniJson)};\nwindow.BOOK_POPOVERS = ${popoversJson};\n`,
  "utf8",
);
stampBookAssets(bookRoot);

console.log(
  `search-index: ${chapters.length} chapters, ${miniDocs.length} sections, ${Object.keys(definitions).length} definitions, MiniSearch ${Math.round(miniJson.length / 1024)} KB + fallback ${Math.round(fallbackJson.length / 1024)} KB -> ${path.relative(process.cwd(), out)}`,
);
