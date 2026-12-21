import { createHighlighter } from "shiki";

const SUPPORTED_LANGS = {
  ts: "ts",
  typescript: "ts",
  tsx: "tsx",
  js: "js",
  javascript: "js",
  jsx: "jsx",
  json: "json",
};

const escapeCodeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const scopeClass = (token) => {
  const scopes = new Set();
  for (const explanation of token.explanation || []) {
    for (const scope of explanation.scopes || []) {
      if (scope && scope.scopeName) scopes.add(scope.scopeName);
    }
  }
  const has = (prefix) =>
    [...scopes].some((scope) => scope === prefix || scope.startsWith(`${prefix}.`));

  if (has("comment")) return "tok-comment";
  if (has("string")) return "tok-string";
  if (has("constant.numeric")) return "tok-number";
  if (has("constant.language") || has("variable.language")) return "tok-keyword";
  if (
    has("entity.name.function") ||
    has("support.function") ||
    has("variable.function") ||
    has("meta.function-call")
  ) {
    return "tok-fn";
  }
  if (
    has("entity.name.type") ||
    has("entity.name.class") ||
    has("entity.name.interface") ||
    has("entity.name.enum") ||
    has("entity.other.inherited-class") ||
    has("support.type") ||
    has("support.class")
  ) {
    return "tok-type";
  }
  if (has("keyword.operator") || has("punctuation")) return "tok-punct";
  if (has("keyword") || has("storage")) return "tok-keyword";
  return "";
};

export async function createCodeHighlighter() {
  const highlighter = await createHighlighter({
    themes: ["vitesse-dark"],
    langs: ["ts", "tsx", "js", "jsx", "json"],
  });

  return (code, language) => {
    const requested = String(language || "").toLowerCase();
    const lang = SUPPORTED_LANGS[requested];
    if (!lang) return escapeCodeHtml(code);

    const result = highlighter.codeToTokens(code, {
      lang,
      theme: "vitesse-dark",
      includeExplanation: true,
    });

    const lines = result.tokens.map((line) => {
      let html = "";
      let pendingClass = "";
      let pendingText = "";
      const flush = () => {
        if (!pendingText) return;
        html += pendingClass
          ? `<span class="${pendingClass}">${escapeCodeHtml(pendingText)}</span>`
          : escapeCodeHtml(pendingText);
        pendingText = "";
        pendingClass = "";
      };
      for (const token of line) {
        const cls = scopeClass(token);
        if (cls === pendingClass) {
          pendingText += token.content;
        } else {
          flush();
          pendingClass = cls;
          pendingText = token.content;
        }
      }
      flush();
      return html;
    });

    return lines.join("\n");
  };
}
