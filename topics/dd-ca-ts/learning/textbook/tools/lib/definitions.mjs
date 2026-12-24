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

export const decode = (text) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      return String.fromCodePoint(parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith("#")) {
      return String.fromCodePoint(parseInt(entity.slice(1), 10));
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });

export const stripHtml = (html) =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();

export const extractDefinitions = (html, file) => {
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

    const bodyMatch = inner.match(/<div class="win-body">\s*([\s\S]*)\s*<\/div>/i);
    const bodySource = bodyMatch ? bodyMatch[1] : inner;
    const defHtml = bodySource
      .replace(/<p class="callout-label">[\s\S]*?<\/p>/i, "")
      .replace(/<p class="term">[\s\S]*?<\/p>/i, "")
      .trim();
    const definition = stripHtml(defHtml);

    if (!idMatch) {
      throw new Error(
        `Определение «${term}» в ${file} без id="term-…". Добавьте стабильный якорь.`,
      );
    }

    defs.push({ id: idMatch[1], term, termEn, definition, bodyHtml: defHtml, file });
    openRe.lastIndex = closeStart;
  }

  return defs;
};
