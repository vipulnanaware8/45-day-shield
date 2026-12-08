import { csvRowSchema, invoiceSchema, settingsSchema } from "./schemas";
import { makeInvoice } from "./test-utils";

const row = (overrides: Record<string, string> = {}) => ({
  invoiceNo: "INV-1",
  supplierName: "Shree Precision Tools",
  udyamNo: "udyam-mh-26-0012345",
  msmeCategory: "micro",
  enterpriseType: "manufacturer",
  invoiceDate: "01/05/2025",
  amount: "₹1,23,456.50",
  ...overrides,
});

function issuePaths(result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) {
  return result.error?.issues.map((i) => i.path.join(".")) ?? [];
}

describe("csvRowSchema", () => {
  it("normalises Indian formats and applies defaults", () => {
    const r = csvRowSchema.parse(row());
    expect(r).toMatchObject({
      udyamNo: "UDYAM-MH-26-0012345",
      msmeCategory: "MICRO",
      enterpriseType: "MANUFACTURER",
      invoiceDate: "2025-05-01",
      amount: 123456.5,
      paidAmount: 0,
      hasWrittenAgreement: false,
    });
  });

  it("defaults blank category to NONE (not covered) and blank type to MANUFACTURER", () => {
    const r = csvRowSchema.parse(row({ msmeCategory: " ", enterpriseType: "" }));
    expect(r.msmeCategory).toBe("NONE");
    expect(r.enterpriseType).toBe("MANUFACTURER");
  });

  it("infers a written agreement when credit days are given", () => {
    expect(csvRowSchema.parse(row({ agreedCreditDays: "30" })).hasWrittenAgreement).toBe(true);
    expect(
      csvRowSchema.parse(row({ agreedCreditDays: "30", hasWrittenAgreement: "no" }))
        .hasWrittenAgreement,
    ).toBe(false);
  });

  it.each([
    ["yes", true],
    ["Y", true],
    ["TRUE", true],
    ["0", false],
    ["No", false],
  ])("parses agreement flag %j", (flag, expected) => {
    expect(csvRowSchema.parse(row({ hasWrittenAgreement: flag })).hasWrittenAgreement).toBe(
      expected,
    );
  });

  it("accepts payment details", () => {
    const r = csvRowSchema.parse(
      row({ amount: "1000", paidAmount: "400", paidDate: "2025-05-20" }),
    );
    expect(r).toMatchObject({ paidAmount: 400, paidDate: "2025-05-20" });
  });

  it.each([
    [{ invoiceNo: "" }, "invoiceNo"],
    [{ supplierName: "x".repeat(201) }, "supplierName"],
    [{ invoiceDate: "31/02/2025" }, "invoiceDate"],
    [{ amount: "abc" }, "amount"],
    [{ amount: "" }, "amount"],
    [{ amount: "0" }, "amount"],
    [{ amount: "-5" }, "amount"],
    [{ msmeCategory: "TINY" }, "msmeCategory"],
    [{ enterpriseType: "RETAIL" }, "enterpriseType"],
    [{ hasWrittenAgreement: "maybe" }, "hasWrittenAgreement"],
    [{ agreedCreditDays: "4.5" }, "agreedCreditDays"],
    [{ amount: "100", paidAmount: "200", paidDate: "2025-05-02" }, "paidAmount"],
    [{ paidAmount: "100" }, "paidDate"],
  ])("rejects %j at %s", (overrides, path) => {
    const result = csvRowSchema.safeParse(row(overrides));
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain(path);
  });
});

describe("invoiceSchema", () => {
  it("accepts a valid invoice", () => {
    const inv = makeInvoice();
    expect(invoiceSchema.parse(inv)).toEqual(inv);
  });
  it("rejects a malformed stored invoice", () => {
    const result = invoiceSchema.safeParse({ ...makeInvoice(), invoiceDate: "05/01/2025" });
    expect(issuePaths(result)).toContain("invoiceDate");
  });
});

describe("settingsSchema", () => {
  it("accepts valid settings and coerces strings", () => {
    expect(
      settingsSchema.parse({
        taxRate: "0.3",
        bankRate: 0.055,
        dueSoonDays: "7",
        asOf: "2025-06-20",
      }),
    ).toEqual({ taxRate: 0.3, bankRate: 0.055, dueSoonDays: 7, asOf: "2025-06-20" });
  });
  it.each([
    [{ taxRate: 1.5 }, "taxRate"],
    [{ bankRate: -0.01 }, "bankRate"],
    [{ dueSoonDays: 100 }, "dueSoonDays"],
    [{ asOf: "today" }, "asOf"],
  ])("rejects %j", (overrides, path) => {
    const result = settingsSchema.safeParse({
      taxRate: 0.25,
      bankRate: 0.055,
      dueSoonDays: 7,
      asOf: "2025-06-20",
      ...overrides,
    });
    expect(issuePaths(result)).toContain(path);
  });
});

describe("date range", () => {
  it.each(["1999-12-31", "0202-05-01", "2100-01-01"])("rejects the implausible date %s", (d) => {
    const r = invoiceSchema.safeParse(makeInvoice({ invoiceDate: d }));
    expect(r.success).toBe(false);
  });
  it("accepts the range limits", () => {
    expect(invoiceSchema.safeParse(makeInvoice({ invoiceDate: "2000-01-01" })).success).toBe(true);
    expect(invoiceSchema.safeParse(makeInvoice({ invoiceDate: "2099-12-31" })).success).toBe(true);
  });
});
