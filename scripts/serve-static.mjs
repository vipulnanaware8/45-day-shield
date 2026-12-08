// Minimal static server for the exported site (used by Playwright e2e tests).
// Mirrors Firebase Hosting's `cleanUrls`: /dashboard serves out/dashboard.html.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(process.argv[2] ?? "out");
const port = Number(process.argv[3] ?? 3100);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

// Send the same site-wide security headers as production, so e2e tests exercise the real CSP.
const { hosting } = JSON.parse(readFileSync(new URL("../firebase.json", import.meta.url), "utf8"));
const SECURITY_HEADERS = Object.fromEntries(
  hosting.headers.find((rule) => rule.source === "**").headers.map((h) => [h.key, h.value]),
);

function resolveFile(urlPath) {
  const safe = normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, "");
  const base = join(root, safe);
  if (!base.startsWith(root)) return null; // path traversal guard
  for (const candidate of [base, `${base}.html`, join(base, "index.html")]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  const file = resolveFile(path);
  const status = file ? 200 : 404;
  const target = file ?? join(root, "404.html");
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": TYPES[extname(target)] ?? "application/octet-stream",
  });
  createReadStream(target).pipe(res);
}).listen(port, () => {
  console.warn(`Serving ${root} on http://localhost:${port}`);
});
