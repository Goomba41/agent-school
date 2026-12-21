import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildManifest, escapeHtml, readText } from "./lib/manifest.mjs";
import { createShell } from "./lib/shell.mjs";
import { stampBookAssets } from "./lib/cache-bust.mjs";

const bookRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = buildManifest(bookRoot);
const { config, topicRoot } = manifest;
const { renderShell } = createShell({ manifest, bookRoot });

const plural = (count, one, few, many) => {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} ${few}`;
  return `${count} ${many}`;
};

const pluralWord = (count, one, few, many) => plural(count, one, few, many).replace(/^\d+\s+/, "");

const contentTemplate = readText(path.join(bookRoot, "content", "index.html"));
if (!contentTemplate) throw new Error("Не найден content/index.html");

const modulesCount = manifest.curriculumModules.length;
const moduleIds = manifest.curriculumModules.map((item) => item.id).sort();
const moduleRange = moduleIds.length
  ? moduleIds.length > 1
    ? `${moduleIds[0]}–${moduleIds[moduleIds.length - 1]}`
    : moduleIds[0]
  : "";
const chaptersCount = manifest.chapters.length;
const projectsCount = fs.existsSync(path.join(topicRoot, "curriculum", "project.md")) ? 1 : 0;

const heroStats = `          <div class="book-stats" aria-label="Кратко о курсе">
            <div class="stat"><strong>${modulesCount}</strong><span>${escapeHtml(pluralWord(modulesCount, "модуль", "модуля", "модулей"))}${moduleRange ? `: ${escapeHtml(moduleRange)}` : ""}</span></div>
            <div class="stat"><strong>${chaptersCount}</strong><span>${escapeHtml(pluralWord(chaptersCount, "глава готова", "главы готовы", "глав готово"))}</span></div>
            <div class="stat"><strong>${projectsCount}</strong><span>${escapeHtml(pluralWord(projectsCount, "сквозной проект", "сквозных проекта", "сквозных проектов"))}</span></div>
          </div>`;

const cardHtml = (entry) => {
  const number = entry.lesson || entry.module;
  if (entry.planned) {
    return `            <span class="chapter-card is-planned" aria-disabled="true">
              <span class="chapter-num">${escapeHtml(number)}</span>
              <span>
                <h3>${escapeHtml(entry.title)}</h3>
                <p>${escapeHtml(entry.summary || "Глава появится позже.")}</p>
                <span class="chapter-card-meta"><span>Глава появится позже</span></span>
              </span>
              <span class="chapter-arrow" aria-hidden="true">→</span>
            </span>`;
  }
  const meta = entry.cardMeta.length
    ? entry.cardMeta.map((item) => `<span>${escapeHtml(item)}</span>`).join("")
    : "<span>Глава учебника</span>";
  return `            <a class="chapter-card" href="${escapeHtml(entry.htmlRel)}">
              <span class="chapter-num">${escapeHtml(number)}</span>
              <span>
                <h3>${escapeHtml(entry.title)}</h3>
                <p>${escapeHtml(entry.summary)}</p>
                <span class="chapter-card-meta">${meta}</span>
              </span>
              <span class="chapter-arrow" aria-hidden="true">→</span>
            </a>`;
};

const pagesHtml = manifest.modules
  .map((module) => {
    const countLabel = module.entries.length > 1
      ? `\n            <span>${escapeHtml(plural(module.entries.length, "урок", "урока", "уроков"))}</span>`
      : "";
    const cards = module.entries.map(cardHtml).join("\n\n");
    return `        <section class="book-section" aria-labelledby="${module.id.toLowerCase()}-title">
          <div class="book-section-head">
            <h2 id="${module.id.toLowerCase()}-title">${escapeHtml(module.sectionLabel)}</h2>${countLabel}
          </div>
          <div class="chapter-cards">
${cards}
          </div>
        </section>`;
  })
  .join("\n\n");

const replacements = {
  "{{SLUG}}": escapeHtml(config.slug),
  "{{BRAND_MARK}}": escapeHtml(config.brandMark),
  "{{BOOK_SHORT_TITLE}}": escapeHtml(config.shortTitle),
  "{{BOOK_SUBTITLE}}": escapeHtml(config.subtitle),
  "{{PAGE_TITLE}}": escapeHtml(config.index.pageTitle || `Учебник — ${config.shortTitle}`),
  "{{MOBILE_TITLE}}": escapeHtml(config.index.mobileTitle || `Учебник · ${config.shortTitle}`),
  "{{EYEBROW}}": escapeHtml(config.index.eyebrow || `Учебник · ${config.slug}`),
  "{{BOOK_TITLE}}": escapeHtml(config.index.title || config.shortTitle),
  "{{LEDE}}": escapeHtml(config.index.lede || ""),
  "{{HERO_STATS}}": heroStats,
  "{{PAGES}}": pagesHtml,
};

let content = contentTemplate;
for (const [token, value] of Object.entries(replacements)) {
  content = content.split(token).join(value);
}
const unresolved = content.match(/\{\{[A-Z0-9_]+\}\}/);
if (unresolved) throw new Error(`content/index.html: не заменён токен ${unresolved[0]}`);

const html = renderShell({
  relPath: "index.html",
  title: config.index.pageTitle || `Учебник — ${config.shortTitle}`,
  mobileTitle: config.index.mobileTitle || `Учебник · ${config.shortTitle}`,
  content,
  containerClass: "book-page",
  footer: config.footer,
});

const outputPath = path.join(bookRoot, "index.html");
fs.writeFileSync(outputPath, html, "utf8");
stampBookAssets(bookRoot);
console.log(`index: ${manifest.modules.length} module(s), ${chaptersCount} chapter(s) -> index.html`);
