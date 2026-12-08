// Next.js static export writes route segment payloads as `__next.<route>/__PAGE__.txt`,
// but the client router requests `__next.<route>.__PAGE__.txt`. Static hosts then answer
// 404, client navigation falls back to an empty page and the console logs errors.
// This maps every nested payload to the flat name the router asks for.
import { posix } from "node:path";

/** Flat alias for a nested segment payload path, or null if `file` is not one. */
export function flatSegmentPath(file) {
  const parts = file.split(/[\\/]/);
  const dir = parts.at(-2);
  if (!dir?.startsWith("__next.") || !file.endsWith(".txt")) return null;
  return posix.join(...parts.slice(0, -2), `${dir}.${parts.at(-1)}`);
}
