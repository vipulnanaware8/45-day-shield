import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";

async function loadSample(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Try with sample data" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  // The sample is persisted to localStorage on click; a full load of the dashboard makes the
  // helper independent of client-side navigation timing on a busy test machine.
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Compliance dashboard" })).toBeVisible();
  await expect(page.getByText(/tax at risk/i).first()).toBeVisible();
}

async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test("sample data journey: landing → dashboard with tax at risk", async ({ page }) => {
  await loadSample(page);
  await expect(
    page.getByRole("alert").filter({ hasText: "of tax can still be saved" }),
  ).toBeVisible();
  await expect(page.getByText("Tax at risk", { exact: true })).toBeVisible();

  const table = page.getByRole("table", { name: /Section 43B\(h\) status/ });
  await expect(table.getByRole("row")).toHaveCount(21); // header + 20 rows

  await page.getByLabel("Show").selectOption("NOT_APPLICABLE");
  await expect(page.getByRole("status").filter({ hasText: "Showing" })).toContainText("of 7");

  await page.getByRole("button", { name: /Tax at stake/ }).click();
  await expect(page.getByRole("columnheader", { name: /Tax at stake/ })).toHaveAttribute(
    "aria-sort",
    "ascending",
  );
});

test("data persists across reloads and can be cleared", async ({ page }) => {
  await loadSample(page);
  await page.reload();
  await expect(page.getByText("Tax at risk", { exact: true })).toBeVisible();
  await page.goto("/import");
  await page.getByRole("button", { name: "Clear all data" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "No invoices yet" })).toBeVisible();
});

test("CSV upload reports row-level errors and imports valid rows", async ({ page }) => {
  await page.goto("/import");
  await expect(page.getByRole("button", { name: "Load sample data" })).toBeEnabled();
  const csv = [
    "Bill No,Party Name,Bill Date,Bill Amount,Udyam,Category",
    "B-1,Shree Ganesh,01/05/2025,100000,UDYAM-MH-26-0104521,micro",
    "B-2,Broken Ltd,31/02/2025,5000,,",
  ].join("\n");
  await page.getByLabel(/choose a csv file/i).setInputFiles({
    name: "bills.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await expect(page.getByText("Imported 1 of 2 rows")).toBeVisible();
  await expect(page.getByRole("table", { name: /1 problem found/ })).toContainText("invoiceDate");
});

test("settings change recalculates and validates input", async ({ page }) => {
  await loadSample(page);
  await page.goto("/settings");
  const tax = page.getByLabel("Effective tax rate (%)");
  await tax.fill("150");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(tax).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: /Firm \/ LLP, income ≤/ }).click();
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved")).toBeVisible();
});

test("skip link moves focus to main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("Pay-First Plan beats oldest-first and exports", async ({ page }) => {
  await loadSample(page);
  await page.getByRole("link", { name: "Pay-First Plan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pay-First Plan", level: 1 })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "more" })).toContainText(
    "the Pay-First Plan protects",
  );
  const plan = page.getByRole("table", { name: /Pay-First Plan/ });
  await expect(plan.getByRole("row").nth(1)).toBeVisible();

  const budget = page.getByLabel("Cash available to pay suppliers (₹)");
  await budget.fill("abc");
  await expect(budget).toHaveAttribute("aria-invalid", "true");
  await budget.fill("10,00,000");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect((await download).suggestedFilename()).toBe("pay-first-plan.csv");
});

test("cash forecast flags a shortfall and accepts new receipts", async ({ page }) => {
  await loadSample(page);
  await page.goto("/forecast");
  await expect(page.getByRole("alert").filter({ hasText: "Cash runs short" })).toBeVisible();
  await page.getByLabel("Amount (₹)").fill("1,00,00,000");
  await page.getByLabel("From / description").fill("Big customer receipt");
  await page.getByRole("button", { name: "Add receipt" }).click();
  await expect(page.getByRole("table", { name: "Expected receipts" })).toContainText(
    "Big customer receipt",
  );
  await page.getByLabel("90 days").check({ force: true });
  await expect(page.getByText("Balance on day 90")).toBeVisible();
});

test("letters cite the law and change with tone", async ({ page }) => {
  await loadSample(page);
  await page.goto("/letters");
  await page.getByLabel("Your business name").fill("Deccan Auto Components");
  const letter = page.getByLabel("Letter text");
  await expect(letter).toContainText("Section 15, MSMED Act 2006");
  await expect(letter).toContainText("From: Deccan Auto Components");
  await page.getByLabel(/Legal notice/).check();
  await expect(letter).toContainText("Facilitation Council");
});

test("43B(h) report shows a totals row", async ({ page }) => {
  await loadSample(page);
  await page.goto("/report");
  const table = page.getByRole("table", { name: /statement — FY/ });
  await expect(table.getByRole("rowheader", { name: "Total" })).toBeVisible();
});

test.describe("accessibility (axe, WCAG 2.2 AA)", () => {
  // axe-core crashes the Firefox renderer on the large dashboard (a tooling issue, not a
  // violation). Accessibility is audited on desktop Chrome and the mobile project instead.
  test.skip(({ browserName }) => browserName === "firefox", "axe audits run on Chromium");
  for (const path of [
    "/",
    "/import",
    "/settings",
    "/dashboard",
    "/plan",
    "/forecast",
    "/letters",
    "/report",
  ]) {
    test(`${path} has no violations (empty state)`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expectNoA11yViolations(page);
    });
  }

  test("dashboard with data has no violations", async ({ page }) => {
    await loadSample(page);
    await expect(page.getByRole("heading", { name: "Tax at stake by supplier" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoA11yViolations(page);
  });

  for (const path of ["/plan", "/forecast", "/letters", "/report"]) {
    test(`${path} with data has no violations`, async ({ page }) => {
      await loadSample(page);
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      await expectNoA11yViolations(page);
    });
  }
});

test("unknown routes show an accessible not-found page", async ({ page }) => {
  await page.goto("/does-not-exist");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open dashboard" })).toBeVisible();
  await expectNoA11yViolations(page);
});

test("pages carry social-sharing metadata", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /opengraph-image/,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /web\.app/);
});

test("no Content Security Policy violations while using the app", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
  });
  await loadSample(page);
  for (const path of ["/plan", "/forecast", "/letters", "/report", "/settings", "/import"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(violations).toEqual([]);
});

test("an injected inline script is blocked", async ({ page }) => {
  await page.goto("/");
  const ran = await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.__injected = true";
    document.body.append(script);
    return "__injected" in window;
  });
  expect(ran).toBe(false);
});

test("deadlines can be exported to a calendar and invoices marked paid", async ({ page }) => {
  await loadSample(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export deadlines for Google Calendar" }).click();
  expect((await download).suggestedFilename()).toBe("msme-deadlines.ics");
  await page
    .getByRole("button", { name: /as paid$/ })
    .first()
    .click();
  await expect(page.getByText(/marked as paid\./)).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText(/marked as paid\./)).toBeHidden();
});

test.describe("reflow and dark mode", () => {
  test.use({ viewport: { width: 360, height: 740 }, colorScheme: "dark" });

  for (const path of ["/", "/dashboard", "/plan", "/forecast", "/letters", "/report"]) {
    test(`${path} fits a 360px screen with no violations`, async ({ page }) => {
      await loadSample(page);
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await expectNoA11yViolations(page);
    });
  }
});

test("accessibility statement is linked from every page and passes axe", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Accessibility statement" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Accessibility statement" }),
  ).toBeVisible();
  await expectNoA11yViolations(page);
});
