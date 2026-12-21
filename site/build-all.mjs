import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(siteDir, "..");
const node = process.execPath;

const run = (script, label) => {
  const absolute = path.resolve(root, script);
  console.log(`\n> ${label || script}`);
  execFileSync(node, [absolute], { cwd: root, stdio: "inherit" });
};

const topicsDir = path.join(root, "topics");
const topics = fs
  .readdirSync(topicsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((slug) => fs.existsSync(path.join(topicsDir, slug, "learning", "textbook", "tools", "build-lessons.mjs")))
  .sort();

for (const slug of topics) {
  const base = `topics/${slug}/learning/textbook/tools`;
  for (const script of [
    "build-lessons.mjs",
    "build-search-index.mjs",
    "build-glossary.mjs",
    "build-dashboard.mjs",
    "build-index.mjs",
  ]) {
    run(`${base}/${script}`, `${slug}: ${script}`);
  }
}

run("site/build-hub.mjs", "hub");
run("site/validate.mjs", "validate");

console.log(`\nbuild-all: ${topics.length} topic(s), hub and validation done`);
