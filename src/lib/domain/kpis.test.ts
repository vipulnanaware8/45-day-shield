import { assessAll } from "./assess";
import { computeKpis, dueByWeek, exposureBySupplier } from "./kpis";
import { TEST_SETTINGS, makeInvoice } from "./test-utils";

describe("computeKpis", () => {
  it("returns zeros and a null score for no data", () => {
    const k = computeKpis([]);
    expect(k.invoiceCount).toBe(0);
    expect(k.msePayables).toBe(0);
    expect(k.complianceScore).toBeNull();
  });

  it("aggregates covered invoices only (asOf 2025-06-20)", () => {
    const invoices = [
      makeInvoice({ amount: 100_000 }), // overdue (deadline 06-15)
      makeInvoice({ amount: 50_000, invoiceDate: "2025-05-10" }), // due 06-24 → due soon
      makeInvoice({ amount: 80_000, paidAmount: 80_000, paidDate: "2025-05-20" }), // on time
      makeInvoice({ amount: 30_000, paidAmount: 30_000, paidDate: "2025-06-18" }), // late
      makeInvoice({ amount: 999_999, msmeCategory: "MEDIUM" }), // not covered
    ];
    const k = computeKpis(assessAll(invoices, TEST_SETTINGS));
    expect(k.invoiceCount).toBe(5);
    expect(k.coveredCount).toBe(4);
    expect(k.msePayables).toBe(150_000);
    expect(k.overdueAmount).toBe(100_000);
    expect(k.overdueCount).toBe(1);
    expect(k.dueSoonAmount).toBe(50_000);
    expect(k.dueSoonCount).toBe(1);
    expect(k.recoverableAmount).toBe(100_000);
    expect(k.taxAtRisk).toBe(25_000);
    expect(k.taxLost).toBe(0);
    expect(k.interestAccrued).toBeGreaterThan(0);
    // judged: on-time, late, overdue → 1 / 3
    expect(k.complianceScore).toBeCloseTo(1 / 3);
  });
});

describe("exposureBySupplier", () => {
  it("groups by supplier and sorts by tax at stake", () => {
    const invoices = [
      makeInvoice({ supplierName: "A", amount: 10_000 }),
      makeInvoice({ supplierName: "B", amount: 90_000 }),
      makeInvoice({ supplierName: "A", amount: 20_000 }),
      makeInvoice({ supplierName: "C", amount: 5_000, msmeCategory: "NONE" }),
      makeInvoice({ supplierName: "D", amount: 70_000, invoiceDate: "2025-06-10" }), // open
      makeInvoice({ supplierName: "E", amount: 40_000, invoiceDate: "2025-06-12" }), // open
    ];
    const rows = exposureBySupplier(assessAll(invoices, TEST_SETTINGS));
    expect(rows.map((r) => r.supplierName)).toEqual(["B", "A", "D", "E"]);
    expect(rows[1]).toMatchObject({ outstanding: 30_000, taxAtRisk: 7_500, invoiceCount: 2 });
  });
});

describe("dueByWeek", () => {
  it("buckets covered unpaid amounts into overdue + weekly windows", () => {
    const invoices = [
      makeInvoice({ amount: 100 }), // deadline 06-15 → overdue
      makeInvoice({ amount: 40, invoiceDate: "2025-05-06" }), // deadline 06-20 → week 1
      makeInvoice({ amount: 60, invoiceDate: "2025-05-12" }), // deadline 06-26 → week 1
      makeInvoice({ amount: 70, invoiceDate: "2025-05-13" }), // deadline 06-27 → week 2
      makeInvoice({ amount: 5, invoiceDate: "2025-09-01" }), // beyond 8 weeks
      makeInvoice({ amount: 9, msmeCategory: "NONE" }), // not covered
      makeInvoice({ amount: 9, paidAmount: 9, paidDate: "2025-05-02" }), // paid
    ];
    const buckets = dueByWeek(assessAll(invoices, TEST_SETTINGS), TEST_SETTINGS.asOf);
    expect(buckets).toHaveLength(9);
    expect(buckets.slice(0, 3).map((b) => [b.label, b.amount, b.count])).toEqual([
      ["Overdue", 100, 1],
      ["Wk 1", 100, 2],
      ["Wk 2", 70, 1],
    ]);
    expect(buckets[1]).toMatchObject({ start: "2025-06-20", end: "2025-06-26" });
    expect(buckets.reduce((s, b) => s + b.amount, 0)).toBe(270);
  });
});
