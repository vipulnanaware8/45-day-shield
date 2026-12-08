// Per-page Content Security Policy for the static export.
//
// Next.js inlines hydration scripts whose content differs per page, and a static host
// cannot issue nonces. So each HTML file gets a <meta> policy listing the SHA-256 of its
// own inline scripts. Browsers enforce it together with the header policy, which means an
// injected inline script is blocked.
import { createHash } from "node:crypto";

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;
const CHARSET_META = /<meta charset="[^"]*"\s*\/?>/i;

const SCRIPT_ORIGINS = ["https://www.google.com/recaptcha/", "https://www.gstatic.com/recaptcha/"];

export function inlineScriptHashes(html) {
  const hashes = [...html.matchAll(INLINE_SCRIPT)].map(
    ([, body]) => `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`,
  );
  return [...new Set(hashes)];
}

/** Returns `html` with the policy inserted before any script can run. */
export function addScriptPolicy(html) {
  const charset = html.match(CHARSET_META)?.[0];
  if (!charset) throw new Error("No <meta charset> found; cannot place the CSP");
  const sources = ["'self'", ...inlineScriptHashes(html), ...SCRIPT_ORIGINS].join(" ");
  const meta = `<meta http-equiv="Content-Security-Policy" content="script-src ${sources}"/>`;
  return html.replace(charset, () => `${charset}${meta}`);
}
