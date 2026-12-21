import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

const cards = topics.map((topic) => {
  const topicDir = path.join(root, "topics", topic.slug);
  const textbookIndex = path.join(topicDir, "learning", "textbook", "index.html");
  const exists = fs.existsSync(textbookIndex);
  const topicMd = readText(path.join(topicDir, "TOPIC.md"));
  const titleMatch = topicMd.match(/^#\s*Тема:\s*(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : topic.name;
  const rawDescription = readWhy(topicMd) || "Учебная программа темы и материалы уроков.";
  const description = rawDescription.charAt(0).toUpperCase() + rawDescription.slice(1);
  const modules = countFiles(path.join(topicDir, "curriculum", "modules"), ".md");
  const chapters = countFiles(path.join(topicDir, "learning", "textbook", "src"), ".md");
  const href = `topics/${topic.slug}/learning/textbook/index.html`;

  if (!exists) {
    return `        <span class="topic-card is-disabled">
          <div class="topic-top"><span class="topic-slug">${escapeHtml(topic.slug)}</span><span class="topic-arrow" aria-hidden="true">→</span></div>
          <h3>${escapeHtml(title)}</h3>
          <p class="topic-desc">${escapeHtml(description)}</p>
          <div class="topic-meta"><span>Учебник скоро появится</span></div>
        </span>`;
  }

  const meta = [
    modules ? plural(modules, "модуль", "модуля", "модулей") : "",
    chapters ? plural(chapters, "глава", "главы", "глав") : "",
    "Поиск · глоссарий · справочник",
  ].filter(Boolean);

  return `        <a class="topic-card" href="${escapeHtml(href)}">
          <div class="topic-top"><span class="topic-slug">${escapeHtml(topic.slug)}</span><span class="topic-arrow" aria-hidden="true">→</span></div>
          <h3>${escapeHtml(title)}</h3>
          <p class="topic-desc">${escapeHtml(description)}</p>
          <div class="topic-meta">${meta.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
        </a>`;
});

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
console.log(`hub: ${topics.length} topic(s) -> index.html`);
