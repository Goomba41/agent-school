import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(siteDir, "..");
const outDir = path.join(root, "public");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

// 1. Hub page at the site root
fs.copyFileSync(path.join(root, "index.html"), path.join(outDir, "index.html"));
fs.writeFileSync(path.join(outDir, ".nojekyll"), "");

// 2. Hub assets (only runtime files)
fs.mkdirSync(path.join(outDir, "site"), { recursive: true });
const hubAssets = ["hub.css", "themes.css", "hub.js", "theme-init.js", "favicon.svg"];
for (const file of hubAssets) {
  fs.copyFileSync(path.join(siteDir, file), path.join(outDir, "site", file));
}
fs.cpSync(path.join(siteDir, "fonts"), path.join(outDir, "site", "fonts"), { recursive: true });

// 3. Topic textbooks, preserving their repository paths
const topicsDir = path.join(root, "topics");
const topics = fs
  .readdirSync(topicsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((slug) => fs.existsSync(path.join(topicsDir, slug, "learning", "textbook", "index.html")))
  .sort();

for (const slug of topics) {
  const source = path.join(topicsDir, slug, "learning", "textbook");
  const dest = path.join(outDir, "topics", slug, "learning", "textbook");
  fs.cpSync(source, dest, { recursive: true });
}

console.log(`pages: hub + ${topics.length} textbook(s) -> public/ (${topics.join(", ") || "none"})`);
