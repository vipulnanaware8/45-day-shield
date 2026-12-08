// Post-build step: copies each nested route payload to the flat path the router fetches.
import { copyFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { flatSegmentPath } from "./segment-paths.mjs";

const root = resolve(process.argv[2] ?? "out");
let copied = 0;
for (const file of readdirSync(root, { recursive: true })) {
  const flat = flatSegmentPath(String(file));
  if (!flat) continue;
  copyFileSync(join(root, String(file)), join(root, flat));
  copied += 1;
}
console.warn(`Added ${copied} flat route payload paths`);
