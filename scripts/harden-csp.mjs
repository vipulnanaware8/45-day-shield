// Post-build step: adds a hash-based script policy to every exported HTML page.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { addScriptPolicy } from "./csp.mjs";

const root = resolve(process.argv[2] ?? "out");
const pages = readdirSync(root, { recursive: true }).filter((file) => file.endsWith(".html"));

for (const page of pages) {
  const path = join(root, page);
  writeFileSync(path, addScriptPolicy(readFileSync(path, "utf8")));
}

console.warn(`Added a script hash policy to ${pages.length} pages`);
