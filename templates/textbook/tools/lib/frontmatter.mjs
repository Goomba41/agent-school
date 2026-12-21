export function unquote(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return value;
}

export function parseFrontMatter(source) {
  if (!source.startsWith("---\n") && !source.startsWith("---\r\n")) {
    return { meta: {}, body: source };
  }
  const bodyStart = source.indexOf("\n");
  const end = source.indexOf("\n---", bodyStart + 1);
  if (end === -1) throw new Error("Не закрыт front matter (---)");
  const block = source.slice(bodyStart + 1, end);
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
}
