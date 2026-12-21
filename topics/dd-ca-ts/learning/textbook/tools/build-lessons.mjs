import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "./vendor/markdown-it.mjs";

const bookRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const topicRoot = path.resolve(bookRoot, "..", "..");
const slug = path.basename(topicRoot);
const srcDir = path.join(bookRoot, "src");

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const WIN_DOTS =
  '<span class="win-dots" aria-hidden="true"><span></span><span></span><span></span></span>';

const CODE_KEYWORDS = new Set([
  "type", "interface", "class", "const", "let", "var", "function", "return",
  "if", "else", "for", "while", "do", "import", "export", "from", "as",
  "extends", "implements", "new", "async", "await", "true", "false", "null",
  "undefined", "readonly", "public", "private", "protected", "enum",
  "switch", "case", "break", "continue", "default", "throw", "try", "catch",
  "finally", "typeof", "instanceof", "in", "of", "void", "this", "super",
  "static", "yield", "delete", "keyof", "infer", "is", "satisfies",
]);

const CODE_BUILTIN_TYPES = new Set([
  "string", "number", "boolean", "any", "unknown", "never", "object", "symbol", "bigint",
]);

const escapeCodeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const highlightCode = (code, language) => {
  const lang = String(language || "").toLowerCase();
  if (!["ts", "tsx", "js", "jsx", "typescript", "javascript", "json"].includes(lang)) {
    return escapeCodeHtml(code);
  }

  let out = "";
  let index = 0;
  const length = code.length;
  const isIdentStart = (ch) => /[A-Za-z_$]/.test(ch);
  const isIdentPart = (ch) => /[A-Za-z0-9_$]/.test(ch);
  const isNumberPart = (ch) => /[0-9a-fA-FxX._]/.test(ch);
  const isPunct = (ch) => /[{}()[\].,;:?=+\-*/<>!|&%^~]/.test(ch);

  while (index < length) {
    const ch = code[index];

    if (/\s/.test(ch)) {
      let end = index + 1;
      while (end < length && /\s/.test(code[end])) end += 1;
      out += escapeCodeHtml(code.slice(index, end));
      index = end;
      continue;
    }

    // comments
    if (ch === "/" && code[index + 1] === "/") {
      let end = code.indexOf("\n", index);
      if (end === -1) end = length;
      out += `<span class="tok-comment">${escapeCodeHtml(code.slice(index, end))}</span>`;
      index = end;
      continue;
    }
    if (ch === "/" && code[index + 1] === "*") {
      let end = code.indexOf("*/", index + 2);
      end = end === -1 ? length : end + 2;
      out += `<span class="tok-comment">${escapeCodeHtml(code.slice(index, end))}</span>`;
      index = end;
      continue;
    }

    // strings
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      let end = index + 1;
      while (end < length) {
        if (code[end] === "\\") {
          end += 2;
          continue;
        }
        if (code[end] === quote) {
          end += 1;
          break;
        }
        end += 1;
      }
      out += `<span class="tok-string">${escapeCodeHtml(code.slice(index, end))}</span>`;
      index = end;
      continue;
    }

    // numbers
    if (/[0-9]/.test(ch)) {
      let end = index + 1;
      while (end < length && isNumberPart(code[end])) end += 1;
      out += `<span class="tok-number">${escapeCodeHtml(code.slice(index, end))}</span>`;
      index = end;
      continue;
    }

    // identifiers
    if (isIdentStart(ch)) {
      let end = index + 1;
      while (end < length && isIdentPart(code[end])) end += 1;
      const word = code.slice(index, end);
      const after = code.slice(end);
      let tokenClass = "";
      if (CODE_KEYWORDS.has(word)) tokenClass = "tok-keyword";
      else if (CODE_BUILTIN_TYPES.has(word)) tokenClass = "tok-type";
      else if (/^[A-Z]/.test(word)) tokenClass = "tok-type";
      else if (/^\s*\(/.test(after)) tokenClass = "tok-fn";
      out += tokenClass
        ? `<span class="${tokenClass}">${escapeCodeHtml(word)}</span>`
        : escapeCodeHtml(word);
      index = end;
      continue;
    }

    // punctuation / operators
    if (isPunct(ch)) {
      let end = index + 1;
      while (end < length && isPunct(code[end])) end += 1;
      out += `<span class="tok-punct">${escapeCodeHtml(code.slice(index, end))}</span>`;
      index = end;
      continue;
    }

    out += escapeCodeHtml(ch);
    index += 1;
  }

  return out;
};

/* ----------------------------- Front matter ------------------------------- */

const parseFrontMatter = (source) => {
  if (!source.startsWith("---\n")) return { meta: {}, body: source };
  const end = source.indexOf("\n---", 4);
  if (end === -1) throw new Error("Не закрыт front matter (---)");
  const block = source.slice(4, end);
  const body = source.slice(end + 4).replace(/^\r?\n/, "");
  const meta = {};
  let currentKey = null;

  for (const rawLine of block.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, "");
    if (!line.trim()) continue;
    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch && currentKey) {
      if (!Array.isArray(meta[currentKey])) meta[currentKey] = [];
      meta[currentKey].push(unquote(listMatch[1].trim()));
      continue;
    }
    const fieldMatch = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!fieldMatch) throw new Error(`Не удалось разобрать front matter: ${rawLine}`);
    const key = fieldMatch[1];
    const value = fieldMatch[2].trim();
    currentKey = key;
    if (!value) {
      meta[key] = "";
    } else if (value.startsWith("[") && value.endsWith("]")) {
      meta[key] = value
        .slice(1, -1)
        .split(",")
        .map((item) => unquote(item.trim()))
        .filter(Boolean);
      currentKey = null;
    } else {
      meta[key] = unquote(value);
      currentKey = null;
    }
  }
  return { meta, body };
};

function unquote(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return value;
}

/* --------------------------- Директивы Markdown --------------------------- */

const parseAttrs = (raw) => {
  const attrs = {};
  if (!raw) return attrs;
  const re = /([A-Za-z0-9_-]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([^\s}]+))/g;
  let match;
  while ((match = re.exec(raw))) {
    let value = match[2] ?? match[3] ?? match[4] ?? "";
    value = value.replace(/\\"/g, '"').replace(/\\'/g, "'");
    attrs[match[1]] = value;
  }
  return attrs;
};

const DIRECTIVE_NAMES = new Set([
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

const CALLOUT_NAMES = {
  why: { cls: "callout--why", label: "Почему это важно" },
  note: { cls: "callout--note", label: "Заметка" },
  warning: { cls: "callout--warning", label: "Обрати внимание" },
  project: { cls: "callout--project", label: "В проекте" },
};

const customDirectives = (md) => {
  md.block.ruler.before(
    "fence",
    "textbook_directive",
    (state, startLine, endLine, silent) => {
      if (state.sCount[startLine] - state.blkIndent >= 4) return false;
      const lineStart = state.bMarks[startLine] + state.tShift[startLine];
      const lineEnd = state.eMarks[startLine];
      const line = state.src.slice(lineStart, lineEnd);
      const openMatch = line.match(/^:::\s*([a-z][a-z0-9-]*)(?:\s*\{([\s\S]*)\})?\s*$/);
      if (!openMatch || !DIRECTIVE_NAMES.has(openMatch[1])) return false;
      if (silent) return true;

      const name = openMatch[1];
      const attrs = parseAttrs(openMatch[2] || "");
      let depth = 1;
      let nextLine = startLine;

      for (nextLine = startLine + 1; nextLine < endLine; nextLine += 1) {
        const start = state.bMarks[nextLine] + state.tShift[nextLine];
        const end = state.eMarks[nextLine];
        const text = state.src.slice(start, end).trim();
        if (/^:::\s*$/.test(text)) {
          depth -= 1;
          if (depth === 0) break;
        } else if (/^:::\s*[a-z][a-z0-9-]*(?:\s*\{[\s\S]*\})?\s*$/.test(text)) {
          depth += 1;
        }
      }
      if (depth !== 0) {
        throw new Error(`Не закрыт блок :::${name} около строки ${startLine + 1}`);
      }

      const oldParent = state.parentType;
      const oldLineMax = state.lineMax;
      state.parentType = "textbook_directive";
      state.lineMax = nextLine;

      let token = state.push("textbook_directive_open", "", 1);
      token.block = true;
      token.info = name;
      token.meta = { attrs, name };
      token.map = [startLine, nextLine];

      state.md.block.tokenize(state, startLine + 1, nextLine);

      token = state.push("textbook_directive_close", "", -1);
      token.block = true;
      token.info = name;
      token.meta = { attrs, name };
      token.map = [startLine, nextLine];

      state.parentType = oldParent;
      state.lineMax = oldLineMax;
      state.line = nextLine + 1;
      return true;
    },
    { alt: ["paragraph", "reference", "blockquote", "list"] },
  );

  md.renderer.rules.textbook_directive_open = (tokens, idx) => {
    const { name, attrs } = tokens[idx].meta;
    const esc = md.utils.escapeHtml;

    if (name === "definition") {
      if (!attrs.id || !/^term-[a-z0-9-]+$/i.test(attrs.id)) {
        throw new Error(`У :::definition нужен id вида "term-..." (получено: ${attrs.id || "нет"})`);
      }
      if (!attrs.term) throw new Error("У :::definition нужен атрибут term");
      const en = attrs.en ? ` <span class="term-en">${esc(attrs.en)}</span>` : "";
      return `<div class="callout callout--definition os-window" id="${esc(attrs.id)}">
<div class="win-bar">
<p class="callout-label">${esc(attrs.label || "Определение")}</p>${WIN_DOTS}
</div>
<div class="win-body">
<p class="term">${esc(attrs.term)}${en}</p>
`;
    }

    if (CALLOUT_NAMES[name]) {
      const cfg = CALLOUT_NAMES[name];
      return `<div class="callout ${cfg.cls} os-window">
<div class="win-bar">
<p class="callout-label">${esc(attrs.label || cfg.label)}</p>${WIN_DOTS}
</div>
<div class="win-body">
`;
    }

    if (name === "notebook") {
      const id = attrs.id || "notebook-title";
      return `<section class="notebook os-window" aria-labelledby="${esc(id)}">
<div class="win-bar"><h2 id="${esc(id)}" class="win-title">${md.renderInline(attrs.title || "Что записать в тетрадь")}</h2>${WIN_DOTS}</div>
<div class="win-body notebook-body">
`;
    }

    if (name === "check") {
      if (!attrs.question) throw new Error("У :::check нужен атрибут question");
      return `<details class="self-check">
<summary>${md.renderInline(attrs.question)}</summary>
<div class="answer">
`;
    }

    if (name === "next-steps") {
      const id = attrs.id || "next-title";
      return `<section class="next-steps os-window" aria-labelledby="${esc(id)}">
<div class="win-bar"><h2 id="${esc(id)}" class="win-title">${md.renderInline(attrs.title || "Что сделать до следующей сессии")}</h2>${WIN_DOTS}</div>
<div class="win-body">
`;
    }

    if (name === "sources") {
      const id = attrs.id || "sources-title";
      return `<section class="sources" aria-labelledby="${esc(id)}">
<h2 id="${esc(id)}">${md.renderInline(attrs.title || "Источники")}</h2>
`;
    }

    if (name === "figure") {
      return `<figure class="figure os-window">
<div class="win-bar"><span class="win-title">Изображение</span>${WIN_DOTS}</div>
<div class="win-body figure-body">
`;
    }

    if (name === "diagram") {
      const staticAttr = attrs.static ? " data-static" : "";
      return `<figure class="diagram os-window"${staticAttr}>
<div class="win-bar"><span class="win-title">Схема</span>${WIN_DOTS}</div>
<div class="diagram-inner">
`;
    }

    return "";
  };

  md.renderer.rules.textbook_directive_close = (tokens, idx) => {
    const { name, attrs } = tokens[idx].meta;
    const esc = md.utils.escapeHtml;

    if (name === "definition" || CALLOUT_NAMES[name]) return "</div>\n</div>\n";
    if (name === "notebook" || name === "next-steps") return "</div>\n</section>\n";
    if (name === "sources") return "</section>\n";
    if (name === "check") return "</div>\n</details>\n";
    if (name === "figure") {
      const credit = attrs.credit
        ? `\n<span class="figure-credit">${md.renderInline(attrs.credit)}</span>`
        : "";
      const caption = attrs.caption
        ? `<figcaption>${md.renderInline(attrs.caption)}${credit}</figcaption>\n`
        : "";
      return `</div>\n${caption}</figure>\n`;
    }
    if (name === "diagram") {
      const caption = attrs.caption ? `<figcaption>${md.renderInline(attrs.caption)}</figcaption>\n` : "";
      return `</div>\n${caption}</figure>\n`;
    }
    return "";
  };

  // id для заголовков: ## Название {#id}
  md.core.ruler.after("inline", "textbook_heading_ids", (state) => {
    for (let index = 0; index < state.tokens.length; index += 1) {
      const token = state.tokens[index];
      if (!token.type || !token.type.startsWith("heading_open")) continue;
      const inline = state.tokens[index + 1];
      if (!inline || inline.type !== "inline" || !inline.children) continue;
      const last = inline.children[inline.children.length - 1];
      if (!last || last.type !== "text") continue;
      const match = last.content.match(/\s*\{#([^}]+)\}\s*$/);
      if (!match) continue;
      token.attrSet("id", match[1].trim());
      last.content = last.content.slice(0, match.index).trimEnd();
    }
  });

  // Таблицы в обёртке для адаптивной прокрутки
  md.renderer.rules.table_open = () =>
    `<div class="table-wrap os-window">
<div class="win-bar"><span class="win-title">Таблица</span>${WIN_DOTS}</div>
<div class="table-scroll">
<table>
`;
  md.renderer.rules.table_close = () => "</table>\n</div>\n</div>\n";

  // Код в едином оформлении .code-block
  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const info = token.info.trim();
    const titleMatch = info.match(/title="((?:[^"\\]|\\.)*)"/);
    const title = titleMatch ? titleMatch[1].replace(/\\"/g, '"') : "";
    const language = info
      .replace(/title="(?:[^"\\]|\\.)*"/g, "")
      .trim()
      .split(/\s+/)[0];
    const label = title || language || "код";
    const classAttr = language ? ` class="language-${escapeHtml(language)}"` : "";
    const highlighted = highlightCode(token.content, language);
    return `<div class="code-block os-window terminal-window">
<div class="win-bar code-title"><span class="win-title">${escapeHtml(label)}</span>${WIN_DOTS}</div>
<pre><code${classAttr}>${highlighted}<span class="terminal-cursor" aria-hidden="true"></span></code></pre>
</div>
`;
  };
};

const semanticHighlights = (md) => {
  const colors = new Set(["green", "orange", "blue", "red"]);

  md.inline.ruler.before("emphasis", "textbook_highlight", (state, silent) => {
    const start = state.pos;
    if (start + 4 > state.posMax) return false;
    if (state.src.slice(start, start + 2) !== "==") return false;

    const close = state.src.indexOf("==", start + 2);
    if (close === -1 || close === start + 2 || close + 2 > state.posMax) return false;

    let nextPos = close + 2;
    let color = "green";
    const suffix = state.src.slice(nextPos, state.posMax).match(/^\{\.([a-z]+)\}/);
    if (suffix) {
      if (!colors.has(suffix[1])) {
        throw new Error(`Неизвестный цвет подсветки: ${suffix[1]}`);
      }
      color = suffix[1];
      nextPos += suffix[0].length;
    }

    if (silent) return true;

    const oldPosMax = state.posMax;
    state.pos = start + 2;
    state.posMax = close;

    const open = state.push("hl_open", "mark", 1);
    open.attrSet("class", `hl hl--${color}`);
    md.inline.tokenize(state);
    state.push("hl_close", "mark", -1);

    state.pos = nextPos;
    state.posMax = oldPosMax;
    return true;
  });

  md.renderer.rules.hl_open = (tokens, idx, options, env, self) =>
    self.renderToken(tokens, idx, options);
  md.renderer.rules.hl_close = (tokens, idx, options, env, self) =>
    self.renderToken(tokens, idx, options);
};

/* ------------------------------ Сборка страницы --------------------------- */

const indexHtml = fs.readFileSync(path.join(bookRoot, "index.html"), "utf8");
const asideMatch = indexHtml.match(/<aside\b[^>]*class="sidebar"[^>]*>([\s\S]*?)<\/aside>/i);
if (!asideMatch) throw new Error("В index.html не найден сайдбар .sidebar");
const sidebarSource = asideMatch[1];

const buildSidebar = (relPath) => {
  const depth = relPath.split("/").length - 1;
  const prefix = "../".repeat(depth);
  let inner = sidebarSource;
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

const md = new MarkdownIt({ html: true, linkify: false, typographer: false, breaks: false });
md.use(customDirectives);
md.use(semanticHighlights);

const listMarkdownFiles = (dir) => {
  const result = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...listMarkdownFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".md")) result.push(full);
  }
  return result;
};

const downloadIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M7 15V9l2.5 3L12 9v6"/><path d="M16 9v5m0 0-2-2m2 2 2-2"/></svg>`;

if (!fs.existsSync(srcDir)) {
  console.log("build-lessons: нет папки src/ с Markdown-уроками — пропускаем");
  process.exit(0);
}

const files = listMarkdownFiles(srcDir).sort();
for (const file of files) {
  const mdRel = path.relative(bookRoot, file).split(path.sep).join("/");
  const source = fs.readFileSync(file, "utf8");
  let parsed;
  try {
    parsed = parseFrontMatter(source);
  } catch (error) {
    throw new Error(`${mdRel}: ${error.message}`);
  }
  const { meta, body } = parsed;

  const htmlRel = mdRel.replace(/^src\//, "").replace(/\.md$/, ".html");
  const htmlPath = path.join(bookRoot, htmlRel);
  const depth = htmlRel.split("/").length - 1;
  const prefix = "../".repeat(depth);
  const mdHref = path.posix.relative(path.posix.dirname(htmlRel), mdRel);
  const mdName = path.posix.basename(mdRel);

  let content;
  try {
    content = md.render(body);
  } catch (error) {
    throw new Error(`${mdRel}: ${error.message}`);
  }

  // Автоматически помечаем ссылки на определения как term-link
  content = content.replace(/<a href="([^"]*#term-[^"]*)">/g, '<a class="term-link" href="$1">');

  // Проверка: у каждого h2 должен быть id
  for (const match of content.matchAll(/<h2([^>]*)>/g)) {
    if (!/\bid="/.test(match[1])) {
      throw new Error(`${mdRel}: найден <h2> без id. Добавьте {#id} к заголовку.`);
    }
  }

  const title = meta.title || "Урок";
  const eyebrow = meta.eyebrow || "";
  const lede = meta.lede || "";
  const pageTitle = meta.page_title || title;
  const mobileTitle = meta.mobile_title || title;
  const metaItems = Array.isArray(meta.meta) ? meta.meta : meta.meta ? [meta.meta] : [];
  const metaHtml = metaItems
    .map((item) => `            <li class="meta-pill">${escapeHtml(item)}</li>`)
    .join("\n");

  const prevHref = meta.prev_href ? `${prefix}${meta.prev_href.replace(/^\.\.\//, "").replace(/^\//, "")}` : "";
  const prevTitle = meta.prev_title || "Предыдущая глава";
  const nextHref = meta.next_href ? `${prefix}${meta.next_href.replace(/^\.\.\//, "").replace(/^\//, "")}` : "";
  const nextTitle = meta.next_title || "Следующая глава";
  const nextDisabled = meta.next_disabled === "true" || meta.next_disabled === true || !nextHref;

  const prevHtml = prevHref
    ? `<a href="${escapeHtml(prevHref)}">
            <span class="nav-dir">← Предыдущая глава</span>
            <span class="nav-title">${escapeHtml(prevTitle)}</span>
          </a>`
    : `<span class="is-disabled">
            <span class="nav-dir">Начало</span>
            <span class="nav-title">${escapeHtml(prevTitle)}</span>
          </span>`;

  const nextHtml =
    nextHref && !nextDisabled
      ? `<a class="is-next" href="${escapeHtml(nextHref)}">
            <span class="nav-dir">Следующая глава →</span>
            <span class="nav-title">${escapeHtml(nextTitle)}</span>
          </a>`
      : `<span class="is-next is-disabled">
            <span class="nav-dir">Следующая глава →</span>
            <span class="nav-title">${escapeHtml(nextTitle)}</span>
          </span>`;

  const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/svg+xml" href="${prefix}assets/favicon.svg">
  <title>${escapeHtml(pageTitle)}</title>
  <script src="${prefix}assets/theme-init.js"></script>
  <link rel="stylesheet" href="${prefix}assets/book.css">
  <link rel="stylesheet" href="${prefix}assets/brutalist.css">
</head>
<body>
  <!-- Сгенерировано из ${escapeHtml(mdRel)}. Не редактируйте вручную; правьте Markdown-источник и пересоберите: node tools/build-lessons.mjs -->
  <a class="skip-link" href="#content">К содержанию</a>
  <div class="reading-progress" aria-hidden="true"><span></span></div>

  <header class="mobile-bar">
    <button class="menu-button" type="button" data-menu-toggle aria-expanded="false" aria-controls="sidebar">
      <span aria-hidden="true">☰</span> Оглавление
    </button>
    <span class="mobile-bar-title">${escapeHtml(mobileTitle)}</span>
  </header>

  <div class="layout">
    ${buildSidebar(htmlRel)}

    <div class="sidebar-backdrop" data-close-sidebar aria-hidden="true"></div>

    <main class="content" id="content">
      <article class="chapter">
        <header class="chapter-header">
          <p class="eyebrow">${escapeHtml(eyebrow)}</p>
          <h1>${escapeHtml(title)}</h1>
          <p class="lede">${escapeHtml(lede)}</p>
          <ul class="meta-row">
${metaHtml}
          </ul>
        </header>

${content}
        <nav class="chapter-nav" aria-label="Навигация по главам">
          ${prevHtml}
          ${nextHtml}
        </nav>
      </article>
    </main>
  </div>

  <div class="reading-tools">
    <div class="keys-hint" aria-label="Горячие клавиши чтения">
      <span><kbd>J</kbd><kbd>K</kbd> <span class="keys-hint-sep" aria-hidden="true">·</span> вверх / вниз</span>
      <div class="keys-hint-row">
        <span><kbd>&lt;</kbd><kbd>&gt;</kbd> <span class="keys-hint-sep" aria-hidden="true">·</span> заголовки</span>
        <span><kbd>[</kbd><kbd>]</kbd> <span class="keys-hint-sep" aria-hidden="true">·</span> главы</span>
      </div>
    </div>
    <a class="md-download" href="${escapeHtml(mdHref)}" download="${escapeHtml(mdName)}" title="Скачать главу в Markdown" aria-label="Скачать главу в Markdown">
      ${downloadIcon}
      <span>markdown</span>
    </a>
  </div>

  <script src="${prefix}assets/reading-state.js"></script>
  <script src="${prefix}assets/vendor/minisearch.js"></script>
  <script src="${prefix}assets/search-index.js"></script>
  <script src="${prefix}assets/book.js"></script>
</body>
</html>
`;

  fs.mkdirSync(path.dirname(htmlPath), { recursive: true });
  fs.writeFileSync(htmlPath, html, "utf8");
  console.log(`lesson: ${mdRel} -> ${htmlRel}`);
}

console.log(`build-lessons: ${files.length} files`);
