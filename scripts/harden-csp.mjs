// Post-build step: adds a hash-based script policy to every exported HTML page.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { addPagePolicy } from "./csp.mjs";

const root = resolve(process.argv[2] ?? "out");
const pages = readdirSync(root, { recursive: true }).filter((file) => file.endsWith(".html"));

for (const page of pages) {
  const path = join(root, page);
  writeFileSync(path, addPagePolicy(readFileSync(path, "utf8")));
}

console.warn(`Added a hash-based content policy to ${pages.length} pages`);
