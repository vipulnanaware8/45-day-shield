// Maps a request path to a file inside the site root, refusing anything outside it.
import { isAbsolute, normalize, relative, resolve, sep } from "node:path";

/**
 * Returns the absolute path that `urlPath` names inside `root`, or null when the path is
 * malformed or escapes the root (`..`, an encoded `%2e%2e`, a NUL byte, or a sibling folder
 * that merely shares the root's name as a prefix, such as `out-private` next to `out`).
 */
export function resolveInRoot(root, urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null; // malformed escape such as "%E0%A4"
  }
  if (decoded.includes("\0")) return null;
  const base = resolve(root);
  const target = resolve(base, normalize(decoded).replace(/^[/\\]+/, ""));
  const rel = relative(base, target);
  if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return null;
  return target;
}
