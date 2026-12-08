import { assessAll } from "./assess";
import { buildReminderLetter, type LetterTone } from "./letters";
import { TEST_SETTINGS, makeInvoice } from "./test-utils";

const base = {
  fromName: "Shree Precision Tools",
  toName: "Deccan Auto Components Pvt Ltd",
  bankRate: TEST_SETTINGS.bankRate,
  date: TEST_SETTINGS.asOf,
};

const assessments = assessAll(
  [
    makeInvoice({ invoiceNo: "SPT-101", amount: 100_000 }),
    makeInvoice({
      invoiceNo: "SPT-102",
      amount: 50_000,
      paidAmount: 50_000,
      paidDate: "2025-05-05",
    }),
    makeInvoice({ invoiceNo: "SPT-103", amount: 25_000, msmeCategory: "MEDIUM" }),
  ],
  TEST_SETTINGS,
);

describe("buildReminderLetter", () => {
  it("returns null when nothing qualifies", () => {
    expect(
      buildReminderLetter({ ...base, tone: "POLITE", assessments: assessments.slice(1) }),
    ).toBeNull();
  });

  it("includes only covered outstanding invoices with totals and legal citations", () => {
    const letter = buildReminderLetter({ ...base, tone: "FIRM", assessments });
    expect(letter).not.toBeNull();
    expect(letter!.invoiceCount).toBe(1);
    expect(letter!.totalOutstanding).toBe(100_000);
    expect(letter!.totalInterest).toBeGreaterThan(0);
    expect(letter!.body).toContain("SPT-101");
    expect(letter!.body).not.toContain("SPT-102");
    expect(letter!.body).not.toContain("SPT-103");
    expect(letter!.body).toContain("Section 16, MSMED Act 2006");
    expect(letter!.body).toContain("Section 43B(h)");
    expect(letter!.body).toContain("18.00%"); // 3 × 6% bank rate
    expect(letter!.body).toContain("Paying before 2026-03-31");
  });

  it.each<[LetterTone, RegExp]>([
    ["POLITE", /gentle reminder/],
    ["FIRM", /within 7 days/],
    ["LEGAL", /Facilitation Council[\s\S]*samadhaan\.msme\.gov\.in/],
  ])("uses the %s tone", (tone, pattern) => {
    const letter = buildReminderLetter({ ...base, tone, assessments });
    expect(letter!.body).toMatch(pattern);
    expect(letter!.subject.length).toBeGreaterThan(10);
  });

  describe("invoices not yet due", () => {
    // Deadline 2025-06-15; as of 2025-06-01 the invoice is open, not overdue.
    const open = assessAll([makeInvoice({ invoiceNo: "SPT-201" })], {
      ...TEST_SETTINGS,
      asOf: "2025-06-01",
    });
    const overdue = assessAll([makeInvoice({ invoiceNo: "SPT-202" })], TEST_SETTINGS);

    it("are included in a polite reminder", () => {
      const letter = buildReminderLetter({ ...base, tone: "POLITE", assessments: open });
      expect(letter!.body).toContain("SPT-201");
      expect(letter!.body).toContain("due 2025-06-15");
    });

    it.each<LetterTone>(["FIRM", "LEGAL"])("are never cited as overdue in a %s letter", (tone) => {
      expect(buildReminderLetter({ ...base, tone, assessments: open })).toBeNull();
      const letter = buildReminderLetter({
        ...base,
        tone,
        assessments: [...open, ...overdue],
      });
      expect(letter!.invoiceCount).toBe(1);
      expect(letter!.body).toContain("SPT-202");
      expect(letter!.body).not.toContain("SPT-201");
    });
  });

  it("pluralises for multiple invoices", () => {
    const many = assessAll(
      [makeInvoice({ amount: 1_000 }), makeInvoice({ amount: 2_000 })],
      TEST_SETTINGS,
    );
    const letter = buildReminderLetter({ ...base, tone: "POLITE", assessments: many });
    expect(letter!.body).toContain("the 2 invoices listed below");
  });

  it("drops the FY hint when the expense year has already closed", () => {
    const old = assessAll([makeInvoice({ invoiceDate: "2025-02-01" })], {
      ...TEST_SETTINGS,
      asOf: "2025-04-05",
    });
    const letter = buildReminderLetter({
      ...base,
      date: "2025-04-05",
      tone: "FIRM",
      assessments: old,
    });
    expect(letter!.body).toContain("claim the deduction in the current year");
  });
});
