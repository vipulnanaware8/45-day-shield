// @vitest-environment node
import { createHash } from "node:crypto";
import { addPagePolicy, inlineScriptHashes } from "./csp.mjs";

const hash = (body) => `'sha256-${createHash("sha256").update(body).digest("base64")}'`;

const HTML = `<html><head><meta charSet="utf-8"/><script src="/a.js"></script></head>
<body><script>one()</script><script>one()</script><script id="d">two("$&")</script></body></html>`;

describe("static-export CSP", () => {
  it("hashes each distinct inline script and skips external ones", () => {
    expect(inlineScriptHashes(HTML)).toEqual([hash("one()"), hash('two("$&")')]);
  });

  it("places the policy before the first script, without unsafe-inline", () => {
    const result = addPagePolicy(HTML);
    expect(result.indexOf("Content-Security-Policy")).toBeLessThan(result.indexOf("<script"));
    const scriptSrc = result.match(/script-src [^;"]*/)?.[0] ?? "";
    expect(scriptSrc).toContain(hash("one()"));
    expect(scriptSrc).not.toContain("unsafe-inline");
    expect(result).toContain("default-src 'self'");
    expect(result).toContain("object-src 'none'");
  });

  it("fails the build when there is nowhere safe to put the policy", () => {
    expect(() => addPagePolicy("<html></html>")).toThrow("charset");
  });
});
