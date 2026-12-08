// Per-page Content Security Policy for the static export.
//
// Next.js inlines hydration scripts whose content differs per page, and a static host cannot
// issue nonces. So every HTML file gets a <meta> policy that allows exactly its own inline
// scripts by SHA-256 hash; no 'unsafe-inline' for scripts anywhere. The Firebase header adds
// the directives a <meta> policy cannot carry (frame-ancestors) plus defence in depth.
import { createHash } from "node:crypto";

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;
const CHARSET_META = /<meta charset="[^"]*"\s*\/?>/i;

const RECAPTCHA = "https://www.google.com/recaptcha/";

/** Fetch directives for every page; `script-src` gets the page's hashes appended. */
export const PAGE_DIRECTIVES = {
  "default-src": ["'self'"],
  "script-src": ["'self'", RECAPTCHA, "https://www.gstatic.com/recaptcha/"],
  // Inline style attributes come from React (charts, progress bars); styles cannot run code.
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:", "blob:"],
  "font-src": ["'self'", "data:"],
  "connect-src": [
    "'self'",
    "https://firebasevertexai.googleapis.com",
    "https://content-firebaseappcheck.googleapis.com",
    RECAPTCHA,
  ],
  "frame-src": [RECAPTCHA, "https://recaptcha.google.com/recaptcha/"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
};

export function inlineScriptHashes(html) {
  const hashes = [...html.matchAll(INLINE_SCRIPT)].map(
    ([, body]) => `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`,
  );
  return [...new Set(hashes)];
}

/** The complete policy for one page. */
export function pagePolicy(html) {
  return Object.entries(PAGE_DIRECTIVES)
    .map(([name, sources]) =>
      name === "script-src"
        ? `${name} ${[sources[0], ...inlineScriptHashes(html), ...sources.slice(1)].join(" ")}`
        : `${name} ${sources.join(" ")}`,
    )
    .join("; ");
}

/** Returns `html` with its policy inserted before any script can run. */
export function addPagePolicy(html) {
  const charset = html.match(CHARSET_META)?.[0];
  if (!charset) throw new Error("No <meta charset> found; cannot place the CSP");
  const meta = `<meta http-equiv="Content-Security-Policy" content="${pagePolicy(html)}"/>`;
  return html.replace(charset, () => `${charset}${meta}`);
}
