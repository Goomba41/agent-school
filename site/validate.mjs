import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(siteDir, "..");

const errors = [];
const rel = (file) => path.relative(root, file).split(path.sep).join("/");
const fail = (message) => errors.push(message);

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
};

const decode = (text) =>
  String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      return String.fromCodePoint(parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith("#")) return String.fromCodePoint(parseInt(entity.slice(1), 10));
    return ENTITIES[entity.toLowerCase()] ?? match;
  });

const safeDecodeUri = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const walk = (dir, predicate, result = [], skip = new Set()) => {
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, predicate, result, skip);
    else if (entry.isFile() && predicate(full)) result.push(full);
  }
  return result;
};

const parseTags = (html) => {
  const tags = [];
  const withoutComments = html.replace(/<!--[\s\S]*?-->/g, "");
  const tagRe = /<([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+[^<>]*?)?)>/g;
  let match;
  while ((match = tagRe.exec(withoutComments))) {
    const name = match[1].toLowerCase();
    const attrs = {};
    const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let attr;
    while ((attr = attrRe.exec(match[2] || ""))) {
      attrs[attr[1].toLowerCase()] = attr[2] ?? attr[3] ?? "";
    }
    tags.push({ name, attrs, raw: match[0] });
  }
  return tags;
};

const KNOWN_DIRECTIVES = new Set([
  "definition",
  "why",
  "note",
  "warning",
  "project",
  "notebook",
  "check",
  "next-steps",
  "sources",
  "figure",
  "diagram",
]);

const parseAttrs = (raw) => {
  const attrs = {};
  const re = /([A-Za-z0-9_-]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([^\s}]+))/g;
  let match;
  while ((match = re.exec(raw || ""))) {
    attrs[match[1]] = (match[2] ?? match[3] ?? match[4] ?? "").replace(/\\"/g, '"');
  }
  return attrs;
};

const topicTextbooks = fs
  .readdirSync(path.join(root, "topics"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => path.join(root, "topics", entry.name, "learning", "textbook"))
  .filter((dir) => fs.existsSync(dir) && fs.existsSync(path.join(dir, "book-config.json")))
  .sort();

const htmlFiles = new Set();
if (fs.existsSync(path.join(root, "index.html"))) htmlFiles.add(path.join(root, "index.html"));

const pendingMarkdownLinks = [];

for (const textbookDir of topicTextbooks) {
  const textbookRel = rel(textbookDir);
  const configPath = path.join(textbookDir, "book-config.json");
  const configText = fs.existsSync(configPath) ? fs.readFileSync(configPath, "utf8") : "";
  if (/\{\{[A-Z0-9_]+\}\}/.test(configText)) {
    fail(`${textbookRel}/book-config.json: остались незаменённые токены`);
  }

  for (const asset of [
    "assets/theme-init.js",
    "assets/book.css",
    "assets/brutalist.css",
    "assets/book.js",
    "assets/reading-state.js",
    "assets/search-index.js",
    "assets/vendor/minisearch.js",
    "content/index.html",
    "content/glossary.html",
    "tools/lib/shell.mjs",
    "tools/lib/manifest.mjs",
    "tools/lib/definitions.mjs",
    "tools/lib/cache-bust.mjs",
  ]) {
    if (!fs.existsSync(path.join(textbookDir, asset))) {
      fail(`${textbookRel}: отсутствует обязательный файл ${asset}`);
    }
  }

  let manifestMod = null;
  let manifest = null;
  const manifestPath = path.join(textbookDir, "tools", "lib", "manifest.mjs");
  if (fs.existsSync(manifestPath)) {
    try {
      manifestMod = await import(`${pathToFileURL(manifestPath).href}?validate=${Date.now()}`);
      manifest = manifestMod.buildManifest(textbookDir);
    } catch (error) {
      fail(`${textbookRel}: ошибка манифеста: ${error.message}`);
    }
  }

  const srcDir = path.join(textbookDir, "src");
  const mdFiles = manifestMod ? manifestMod.listMarkdownFiles(srcDir) : walk(srcDir, (f) => f.endsWith(".md"));
  for (const file of mdFiles) {
    const mdRel = rel(file);
    let text = "";
    try {
      text = fs.readFileSync(file, "utf8");
    } catch (error) {
      fail(`${mdRel}: не читается: ${error.message}`);
      continue;
    }
    if (manifestMod) {
      try {
        const parsed = manifestMod.parseFrontMatter(text);
        for (const field of ["title", "eyebrow", "lede"]) {
          if (!parsed.meta[field] || !String(parsed.meta[field]).trim()) {
            fail(`${mdRel}: во front matter отсутствует обязательное поле ${field}`);
          }
        }
      } catch (error) {
        fail(`${mdRel}: ${error.message}`);
      }
    }

    const lines = text.split(/\r?\n/);
    let inFence = false;
    let fenceMarker = "";
    const stack = [];
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
      if (fenceMatch) {
        if (!inFence) {
          inFence = true;
          fenceMarker = fenceMatch[1][0];
        } else if (fenceMatch[1][0] === fenceMarker) {
          inFence = false;
        }
        continue;
      }
      if (inFence) continue;

      if (/^:::\s*$/.test(line.trim())) {
        if (!stack.length) {
          fail(`${mdRel}:${index + 1}: закрывающий ::: без открытого блока`);
        } else {
          stack.pop();
        }
        continue;
      }
      const open = line.trim().match(/^:::\s*([a-z][a-z0-9-]*)(?:\s*\{([\s\S]*)\})?\s*$/);
      if (open) {
        if (!KNOWN_DIRECTIVES.has(open[1])) {
          fail(`${mdRel}:${index + 1}: неизвестная директива :::${open[1]}`);
        }
        if (open[1] === "definition") {
          const attrs = parseAttrs(open[2] || "");
          if (!attrs.id || !/^term-[a-z0-9-]+$/i.test(attrs.id)) {
            fail(`${mdRel}:${index + 1}: у :::definition нужен id вида term-…`);
          }
          if (!attrs.term) fail(`${mdRel}:${index + 1}: у :::definition нужен атрибут term`);
        }
        if (open[1] === "check" && !parseAttrs(open[2] || "").question) {
          fail(`${mdRel}:${index + 1}: у :::check нужен атрибут question`);
        }
        stack.push({ name: open[1], line: index + 1 });
        continue;
      }
      if (/^##\s+/.test(line) && !/\{#([^}]+)\}\s*$/.test(line)) {
        fail(`${mdRel}:${index + 1}: у заголовка h2 нет {#id}`);
      }
    }
    if (inFence) fail(`${mdRel}: не закрыт блок кода`);
    for (const item of stack) fail(`${mdRel}:${item.line}: не закрыт блок :::${item.name}`);

    const htmlPath = path.join(textbookDir, rel(file).slice(textbookRel.length + 1).replace(/^src\//, "").replace(/\.md$/, ".html"));
    const withoutFences = text.replace(/^\s*(`{3,}|~{3,})[\s\S]*?^\s*\1\s*$/gm, "");
    const linkRe = /!?\[[^\]]*\]\(([^)]+)\)/g;
    let link;
    while ((link = linkRe.exec(withoutFences))) {
      let target = link[1].trim();
      if (target.startsWith("<") && target.includes(">")) target = target.slice(1, target.indexOf(">"));
      target = target.split(/\s+["']/)[0];
      if (!target || /^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target)) {
        if (target.startsWith("#")) {
          pendingMarkdownLinks.push({
            source: `${mdRel}:${decode(withoutFences.slice(0, link.index).split("\n").length)}`,
            targetFile: htmlPath,
            anchor: safeDecodeUri(target.slice(1)),
          });
        }
        continue;
      }
      const hashIndex = target.indexOf("#");
      const beforeHash = hashIndex === -1 ? target : target.slice(0, hashIndex);
      const anchor = hashIndex === -1 ? "" : safeDecodeUri(target.slice(hashIndex + 1));
      const pathOnly = target.split("#")[0].split("?")[0];
      const resolved = path.resolve(path.dirname(htmlPath), safeDecodeUri(pathOnly));
      pendingMarkdownLinks.push({
        source: `${mdRel}:${decode(withoutFences.slice(0, link.index).split("\n").length)}`,
        targetFile: resolved,
        anchor,
        mustExist: true,
      });
    }
  }

  for (const file of walk(textbookDir, (f) => f.endsWith(".html"), [], new Set(["assets", "tools", "content"]))) {
    htmlFiles.add(file);
  }
}

const htmlInfo = new Map();
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const fileRel = rel(file);
  if (/\{\{[A-Z0-9_]+\}\}/.test(html)) {
    fail(`${fileRel}: в HTML остались незаменённые токены`);
  }
  const tags = parseTags(html);
  const ids = new Map();
  for (const tag of tags) {
    if (tag.attrs.id) {
      const id = decode(tag.attrs.id);
      if (ids.has(id)) fail(`${fileRel}: дублирующийся id="${id}"`);
      ids.set(id, tag);
    }
    if (tag.name === "h2" && !tag.attrs.id && html.includes('<article class="chapter">')) {
      fail(`${fileRel}: <h2> без id`);
    }
    if (/\bcallout--definition\b/.test(tag.attrs.class || "") && !/^term-[a-z0-9-]+$/i.test(tag.attrs.id || "")) {
      fail(`${fileRel}: определение без id вида term-…`);
    }
  }
  htmlInfo.set(file, { tags, ids, html });
}

const checkAnchor = (sourceDesc, targetFile, anchor) => {
  if (!anchor) return;
  const info = htmlInfo.get(targetFile);
  if (!info) return;
  if (!info.ids.has(anchor)) {
    fail(`${sourceDesc}: не найден якорь #${anchor} в ${rel(targetFile)}`);
  }
};

for (const file of htmlFiles) {
  const info = htmlInfo.get(file);
  const fileRel = rel(file);
  for (const tag of info.tags) {
    for (const attrName of ["href", "src"]) {
      const raw = tag.attrs[attrName];
      if (raw === undefined) continue;
      const value = decode(raw).trim();
      if (!value) continue;
      if (/^(?:[a-z][a-z0-9+.-]*:|data:)/i.test(value)) continue;
      const desc = `${fileRel} <${tag.name} ${attrName}="${raw}">`;
      if (value.startsWith("#")) {
        checkAnchor(desc, file, safeDecodeUri(value.slice(1)));
        continue;
      }
      const hashIndex = value.indexOf("#");
      const beforeHash = hashIndex === -1 ? value : value.slice(0, hashIndex);
      const anchor = hashIndex === -1 ? "" : safeDecodeUri(value.slice(hashIndex + 1));
      const queryIndex = beforeHash.indexOf("?");
      const pathOnly = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
      if (!pathOnly) continue;
      const target = path.resolve(path.dirname(file), safeDecodeUri(pathOnly));
      if (!fs.existsSync(target)) {
        fail(`${desc}: файл не найден (${rel(target)})`);
        continue;
      }
      if (anchor) checkAnchor(desc, target, anchor);
    }
  }
}

for (const pending of pendingMarkdownLinks) {
  const targetFile = pending.targetFile;
  if (!fs.existsSync(targetFile)) {
    fail(`${pending.source}: цель ссылки не найдена (${rel(targetFile)})`);
    continue;
  }
  if (pending.anchor) checkAnchor(pending.source, targetFile, pending.anchor);
}

const cssFiles = [];
if (fs.existsSync(path.join(root, "site"))) {
  cssFiles.push(...walk(path.join(root, "site"), (f) => f.endsWith(".css")));
}
for (const textbookDir of topicTextbooks) {
  const assetsDir = path.join(textbookDir, "assets");
  if (fs.existsSync(assetsDir)) cssFiles.push(...walk(assetsDir, (f) => f.endsWith(".css")));
}
for (const cssFile of cssFiles) {
  const css = fs.readFileSync(cssFile, "utf8");
  const urlRe = /url\(\s*["']?([^"')]+)["']?\s*\)/g;
  let match;
  while ((match = urlRe.exec(css))) {
    const raw = match[1].trim();
    if (!raw || raw.startsWith("#") || /^(?:[a-z][a-z0-9+.-]*:|data:)/i.test(raw)) continue;
    const clean = raw.split("#")[0].split("?")[0];
    const target = path.resolve(path.dirname(cssFile), safeDecodeUri(clean));
    if (!fs.existsSync(target)) {
      fail(`${rel(cssFile)}: url(${raw}) ведёт на отсутствующий файл ${rel(target)}`);
    }
  }
}

if (errors.length) {
  console.error(`validate: найдено ошибок: ${errors.length}`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(`validate: ок (${htmlFiles.size} HTML-страниц, ${topicTextbooks.length} учебник(ов))`);
