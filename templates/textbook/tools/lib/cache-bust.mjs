import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BOOK_ASSETS = [
  "assets/theme-init.js",
  "assets/book.css",
  "assets/brutalist.css",
  "assets/book.js",
  "assets/vendor/minisearch.js",
  "assets/search-index.js",
];

const hashFile = (file) => {
  if (!fs.existsSync(file)) return null;
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 10);
};

const stampUrl = (rawUrl, hashes) => {
  const hashIndex = rawUrl.indexOf("#");
  const beforeHash = hashIndex === -1 ? rawUrl : rawUrl.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : rawUrl.slice(hashIndex);
  const queryIndex = beforeHash.indexOf("?");
  const pathOnly = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : beforeHash.slice(queryIndex + 1);
  const stripped = pathOnly.replace(/^(?:\.\.\/)+/, "").replace(/^\.\//, "");
  if (!hashes.has(stripped)) return rawUrl;
  const params = new URLSearchParams(query);
  params.set("v", hashes.get(stripped));
  return `${pathOnly}?${params.toString()}${hash}`;
};

const walkHtml = (dir, result = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "assets" || entry.name === "tools") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, result);
    else if (entry.isFile() && entry.name.endsWith(".html")) result.push(full);
  }
  return result;
};

export function stampBookAssets(bookRoot, assetList = BOOK_ASSETS) {
  const hashes = new Map();
  for (const rel of assetList) {
    const hash = hashFile(path.join(bookRoot, rel));
    if (hash) hashes.set(rel, hash);
  }
  if (!hashes.size) return;

  for (const file of walkHtml(bookRoot)) {
    const html = fs.readFileSync(file, "utf8");
    const next = html.replace(/(\b(?:href|src)=")([^"]+)(")/g, (match, pre, url, post) => {
      const stamped = stampUrl(url, hashes);
      return stamped === url ? match : `${pre}${stamped}${post}`;
    });
    if (next !== html) fs.writeFileSync(file, next, "utf8");
  }
}

export function stampHtmlFile(file, assetMap) {
  if (!fs.existsSync(file)) return;
  const hashes = new Map();
  for (const rel of assetMap) {
    const hash = hashFile(path.join(path.dirname(file), rel));
    if (hash) hashes.set(rel, hash);
  }
  const html = fs.readFileSync(file, "utf8");
  const next = html.replace(/(\b(?:href|src)=")([^"]+)(")/g, (match, pre, url, post) => {
    const stamped = stampUrl(url, hashes);
    return stamped === url ? match : `${pre}${stamped}${post}`;
  });
  if (next !== html) fs.writeFileSync(file, next, "utf8");
}
