import { expect, test } from "@playwright/test";

// Security headers come from Firebase Hosting, so this check only runs against the
// deployed site (E2E_BASE_URL); the local static server does not send them.
test.skip(!process.env.E2E_BASE_URL, "runs only against the deployed site");

test("@smoke deployed pages send the security headers", async ({ request }) => {
  const res = await request.get("/");
  expect(res.status()).toBe(200);
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("object-src 'none'");
  expect(h["strict-transport-security"]).toContain("max-age=");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["cache-control"]).toBe("no-cache");
});

test("@smoke every page carries a hash-based policy without unsafe-inline scripts", async ({
  request,
}) => {
  for (const path of ["/", "/dashboard", "/plan", "/report"]) {
    const html = await (await request.get(path)).text();
    expect(html.match(/script-src [^;"]*/)?.[0], path).not.toContain("unsafe-inline");
    expect(html, path).toMatch(
      /http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-/,
    );
  }
});

test("@smoke unknown paths return 404", async ({ request }) => {
  expect((await request.get("/no-such-page")).status()).toBe(404);
});

test("@smoke publishes a security.txt contact", async ({ request }) => {
  const res = await request.get("/.well-known/security.txt");
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain("Contact:");
});
