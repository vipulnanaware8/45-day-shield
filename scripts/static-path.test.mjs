import { join, resolve } from "node:path";
import { resolveInRoot } from "./static-path.mjs";

const root = resolve("site", "out");

describe("resolveInRoot", () => {
  it.each([
    ["/", root],
    ["/dashboard", join(root, "dashboard")],
    ["/_next/static/app.js", join(root, "_next", "static", "app.js")],
    ["/a/../b.html", join(root, "b.html")],
    ["/template%20copy.csv", join(root, "template copy.csv")],
    // Like a browser, ".." in an absolute URL path stops at the site root.
    ["/../secret.txt", join(root, "secret.txt")],
    ["/%2e%2e/%2e%2e/secret.txt", join(root, "secret.txt")],
  ])("maps %s inside the root", (path, expected) => {
    expect(resolveInRoot(root, path)).toBe(expected);
  });

  it.each([
    "../secret.txt",
    "..%2fsecret.txt",
    "../out-private/data.json", // a sibling that shares the root's name as a prefix
    "/file%00.html",
    "/%E0%A4", // malformed escape: must be refused, not crash the server
  ])("refuses %s", (path) => {
    expect(resolveInRoot(root, path)).toBeNull();
  });
});
