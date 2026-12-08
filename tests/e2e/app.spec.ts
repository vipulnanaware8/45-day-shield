import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";

async function loadSample(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Try with sample data" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Compliance dashboard" })).toBeVisible();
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

test.describe("accessibility (axe, WCAG 2.2 AA)", () => {
  for (const path of ["/", "/import", "/settings", "/dashboard"]) {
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
});
