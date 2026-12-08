import { assessAll } from "./assess";
import { buildFyReport, reportYears } from "./report";
import { TEST_SETTINGS, makeInvoice } from "./test-utils";

const settings = { ...TEST_SETTINGS, asOf: "2025-06-20" };
const assessments = assessAll(
  [
    // FY 2024-25 (expense dates before 1 April 2025)
    makeInvoice({ supplierName: "A", invoiceDate: "2025-02-01", amount: 100 }), // locked
    makeInvoice({
      supplierName: "A",
      invoiceDate: "2025-01-01",
      amount: 50,
      paidAmount: 50,
      paidDate: "2025-01-20",
    }), // on time
    makeInvoice({ supplierName: "B", invoiceDate: "2025-03-01", amount: 30 }), // deadline 04-15 → locked
    // FY 2025-26
    makeInvoice({ supplierName: "A", invoiceDate: "2025-05-01", amount: 70 }), // overdue, recoverable
    makeInvoice({
      supplierName: "C",
      invoiceDate: "2025-05-01",
      amount: 9,
      msmeCategory: "MEDIUM",
    }),
  ],
  settings,
);

describe("reportYears", () => {
  it("lists FYs with covered invoices, newest first", () => {
    expect(reportYears(assessments)).toEqual(["2026-03-31", "2025-03-31"]);
  });
});

describe("buildFyReport", () => {
  it("groups by supplier with disallowed and at-risk amounts", () => {
    const r = buildFyReport(assessments, "2025-03-31");
    expect(r.label).toBe("FY 2024-25");
    expect(r.rows.map((x) => x.supplierName)).toEqual(["A", "B"]);
    expect(r.rows[0]).toMatchObject({
      udyamNo: "UDYAM-MH-26-0012345",
      msmeCategory: "MICRO",
      invoiceCount: 2,
      invoiceValue: 150,
      paidOnTime: 50,
      outstanding: 100,
      disallowed: 100,
      atRisk: 0,
    });
    expect(r.totals).toMatchObject({ invoiceCount: 3, invoiceValue: 180, disallowed: 130 });
    expect(r.totals.interest).toBeGreaterThan(0);
  });

  it("excludes non-covered suppliers and other years", () => {
    const r = buildFyReport(assessments, "2026-03-31");
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({ supplierName: "A", atRisk: 70, disallowed: 0 });
  });

  it("returns an empty report for a year without data", () => {
    const r = buildFyReport(assessments, "2030-03-31");
    expect(r.rows).toEqual([]);
    expect(r.totals.invoiceValue).toBe(0);
  });
});
