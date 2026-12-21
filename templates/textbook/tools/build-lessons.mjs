import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "./vendor/markdown-it.mjs";
import { parseFrontMatter } from "./lib/frontmatter.mjs";
import { buildManifest, escapeHtml } from "./lib/manifest.mjs";
import { createShell } from "./lib/shell.mjs";
import { createCodeHighlighter } from "./lib/highlight.mjs";
import { stampBookAssets } from "./lib/cache-bust.mjs";

const bookRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const topicRoot = path.resolve(bookRoot, "..", "..");
const slug = path.basename(topicRoot);
const srcDir = path.join(bookRoot, "src");

const WIN_DOTS =
  '<span class="win-dots" aria-hidden="true"><span></span><span></span><span></span></span>';

let highlightCode = (code) =>
  String(code)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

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

const manifest = buildManifest(bookRoot);
const { renderShell, chapterNav } = createShell({ manifest, bookRoot });
const chapterBySrc = new Map(manifest.chapters.map((chapter) => [chapter.srcRel, chapter]));

const downloadIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M7 15V9l2.5 3L12 9v6"/><path d="M16 9v5m0 0-2-2m2 2 2-2"/></svg>`;

const files = manifest.chapters.map((chapter) => path.join(bookRoot, chapter.srcRel));
if (!files.length) {
  console.log("build-lessons: нет Markdown-уроков в src/ — пропускаем");
  process.exit(0);
}

highlightCode = await createCodeHighlighter();

const md = new MarkdownIt({ html: true, linkify: false, typographer: false, breaks: false });
md.use(customDirectives);
md.use(semanticHighlights);

for (const file of files) {
  const mdRel = path.relative(bookRoot, file).split(path.sep).join("/");
  const chapter = chapterBySrc.get(mdRel);
  const source = fs.readFileSync(file, "utf8");
  let parsed;
  try {
    parsed = parseFrontMatter(source);
  } catch (error) {
    throw new Error(`${mdRel}: ${error.message}`);
  }
  const { body } = parsed;

  const htmlRel = chapter.htmlRel;
  const htmlPath = path.join(bookRoot, htmlRel);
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

  const metaHtml = chapter.metaItems
    .map((item) => `            <li class="meta-pill">${escapeHtml(item)}</li>`)
    .join("\n");

  const article = `<article class="chapter">
        <header class="chapter-header">
          <p class="eyebrow">${escapeHtml(chapter.eyebrow)}</p>
          <h1>${escapeHtml(chapter.title)}</h1>
          <p class="lede">${escapeHtml(chapter.lede)}</p>
          <ul class="meta-row">
${metaHtml}
          </ul>
        </header>

${content}
        ${chapterNav(chapter)}
      </article>`;

  const readingTools = `  <div class="reading-tools">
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
  </div>`;

  const html = renderShell({
    relPath: htmlRel,
    title: chapter.pageTitle,
    mobileTitle: chapter.mobileTitle,
    content: article,
    afterLayout: readingTools,
    comment: `Сгенерировано из ${escapeHtml(mdRel)}. Не редактируйте вручную; правьте Markdown-источник и пересоберите: node tools/build-lessons.mjs`,
  });

  fs.mkdirSync(path.dirname(htmlPath), { recursive: true });
  fs.writeFileSync(htmlPath, html, "utf8");
  console.log(`lesson: ${mdRel} -> ${htmlRel}`);
}

stampBookAssets(bookRoot);
console.log(`build-lessons: ${files.length} files`);
