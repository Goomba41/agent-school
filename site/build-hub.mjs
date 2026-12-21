import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(siteDir, "..");

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const readText = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "");

const loadTopicManifest = async (topicDir) => {
  const textbookDir = path.join(topicDir, "learning", "textbook");
  const manifestPath = path.join(textbookDir, "tools", "lib", "manifest.mjs");
  if (!fs.existsSync(manifestPath)) return null;
  try {
    const mod = await import(`${pathToFileURL(manifestPath).href}?t=${Date.now()}`);
    return mod.buildManifest(textbookDir);
  } catch (error) {
    console.warn(`hub: манифест ${path.relative(root, manifestPath)} недоступен: ${error.message}`);
    return null;
  }
};

const stampHubAssets = (file) => {
  const assets = ["site/theme-init.js", "site/hub.css", "site/themes.css", "site/hub.js"];
  const hashes = new Map();
  for (const rel of assets) {
    const assetPath = path.join(root, rel);
    if (!fs.existsSync(assetPath)) continue;
    const hash = crypto.createHash("sha256").update(fs.readFileSync(assetPath)).digest("hex").slice(0, 10);
    hashes.set(rel, hash);
  }
  if (!hashes.size) return;
  const html = fs.readFileSync(file, "utf8");
  const next = html.replace(/(\b(?:href|src)=")([^"]+)(")/g, (match, pre, url, post) => {
    const hashIndex = url.indexOf("#");
    const beforeHash = hashIndex === -1 ? url : url.slice(0, hashIndex);
    const hashPart = hashIndex === -1 ? "" : url.slice(hashIndex);
    const queryIndex = beforeHash.indexOf("?");
    const pathOnly = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
    const query = queryIndex === -1 ? "" : beforeHash.slice(queryIndex + 1);
    const stripped = pathOnly.replace(/^\.\//, "");
    if (!hashes.has(stripped)) return match;
    const params = new URLSearchParams(query);
    params.set("v", hashes.get(stripped));
    return `${pre}${pathOnly}?${params.toString()}${hashPart}${post}`;
  });
  if (next !== html) fs.writeFileSync(file, next, "utf8");
};

const registry = readText(path.join(root, "topics", "registry.md"));
const topics = [];
for (const line of registry.split(/\r?\n/)) {
  const match = line.match(/^\|\s*([a-z][a-z0-9-]*)\s*\|\s*([^|]+?)\s*\|/i);
  if (!match) continue;
  const slug = match[1];
  if (slug === "slug") continue;
  if (!fs.existsSync(path.join(root, "topics", slug))) continue;
  topics.push({ slug, name: match[2].trim() });
}

const plural = (count, one, few, many) => {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} ${few}`;
  return `${count} ${many}`;
};

const readWhy = (markdown) => {
  const lines = markdown.split(/\r?\n/);
  const index = lines.findIndex((line) => line.includes("**Зачем учится:**"));
  if (index === -1) return "";
  const parts = [lines[index].replace(/^.*\*\*Зачем учится:\*\*\s*/, "")];
  for (let i = index + 1; i < lines.length; i += 1) {
    if (/^\s{2,}\S/.test(lines[i])) parts.push(lines[i].trim());
    else break;
  }
  return parts.join(" ").replace(/\s+/g, " ").trim();
};

const countFiles = (dir, extension) => {
  if (!fs.existsSync(dir)) return 0;
  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) count += countFiles(full, extension);
    else if (entry.isFile() && entry.name.endsWith(extension)) count += 1;
  }
  return count;
};

const readProgress = (topicDir, fallbackModules) => {
  const progressMd = readText(path.join(topicDir, "learning", "state", "progress.md"));
  const rows = [];
  for (const line of progressMd.split(/\r?\n/)) {
    if (!/^\|\s*M\d{2}\s*\|/.test(line)) continue;
    const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim().replace(/`/g, ""));
    if (cells.length >= 5) rows.push({ id: cells[0], status: cells[2], credit: cells[4] });
  }
  const total = Math.max(rows.length, fallbackModules || 0);
  const completed = rows.filter((row) => row.status === "credited" || /заверш[её]н/i.test(row.credit)).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percent };
};

const cards = [];
for (const topic of topics) {
  const topicDir = path.join(root, "topics", topic.slug);
  const textbookIndex = path.join(topicDir, "learning", "textbook", "index.html");
  const exists = fs.existsSync(textbookIndex);
  const topicMd = readText(path.join(topicDir, "TOPIC.md"));
  const titleMatch = topicMd.match(/^#\s*Тема:\s*(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : topic.name;
  const rawDescription = readWhy(topicMd) || "Учебная программа темы и материалы уроков.";
  const description = rawDescription.charAt(0).toUpperCase() + rawDescription.slice(1);
  const manifest = exists ? await loadTopicManifest(topicDir) : null;
  const modules = manifest?.curriculumModules?.length || countFiles(path.join(topicDir, "curriculum", "modules"), ".md");
  const chapters = manifest?.chapters?.length || countFiles(path.join(topicDir, "learning", "textbook", "src"), ".md");
  const href = `topics/${topic.slug}/learning/textbook/index.html`;
  const progress = readProgress(topicDir, modules);

  if (!exists) {
    cards.push(`        <span class="topic-card is-disabled">
          <div class="topic-content">
            <div class="topic-top"><span class="topic-slug">${escapeHtml(topic.slug)}</span><span class="topic-arrow" aria-hidden="true">→</span></div>
            <h3>${escapeHtml(title)}</h3>
            <p class="topic-desc">${escapeHtml(description)}</p>
            <div class="topic-meta"><span>Учебник скоро появится</span></div>
          </div>
        </span>`);
    continue;
  }

  const meta = [
    modules ? plural(modules, "модуль", "модуля", "модулей") : "",
    chapters ? plural(chapters, "глава", "главы", "глав") : "",
    "Поиск · глоссарий · справочник",
  ].filter(Boolean);

  cards.push(`        <a class="topic-card" href="${escapeHtml(href)}">
          <div class="topic-content">
            <div class="topic-top"><span class="topic-slug">${escapeHtml(topic.slug)}</span><span class="topic-arrow" aria-hidden="true">→</span></div>
            <h3>${escapeHtml(title)}</h3>
            <p class="topic-desc">${escapeHtml(description)}</p>
            <div class="topic-meta">${meta.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
          </div>
          <div class="topic-progress" role="img" aria-label="Пройдено ${progress.percent}% курса: ${progress.completed} из ${progress.total} модулей" title="Пройдено ${progress.completed} из ${progress.total} модулей">
            <div class="topic-ring" style="--progress:${progress.percent}"><span>${progress.percent}%</span></div>
            <span class="topic-progress-caption">${progress.completed} из ${progress.total} модулей</span>
          </div>
        </a>`);
}

const markup = cards.length
  ? cards.join("\n")
  : `        <p class="empty-note">Темы пока не добавлены. Учебник появится здесь после запуска первого курса.</p>`;

const indexPath = path.join(root, "index.html");
const html = readText(indexPath);
const startMarker = "<!-- TOPICS:START -->";
const endMarker = "<!-- TOPICS:END -->";
const start = html.indexOf(startMarker);
const end = html.indexOf(endMarker);
if (start === -1 || end === -1 || end < start) {
  throw new Error("В index.html не найдены маркеры TOPICS:START / TOPICS:END");
}
const updated = `${html.slice(0, start + startMarker.length)}\n${markup}\n        ${html.slice(end)}`;
fs.writeFileSync(indexPath, updated, "utf8");
stampHubAssets(indexPath);
console.log(`hub: ${topics.length} topic(s) -> index.html`);
