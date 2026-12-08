import { assessAll } from "./assess";
import { type ForecastPoint, forecastCash, summarizeByWeek } from "./forecast";
import { TEST_SETTINGS, makeInvoice } from "./test-utils";

const asOf = TEST_SETTINGS.asOf; // 2025-06-20

describe("forecastCash", () => {
  it("pays overdue invoices today and returns horizon + 1 points", () => {
    const assessments = assessAll([makeInvoice({ amount: 100_000 })], TEST_SETTINGS);
    const f = forecastCash({
      openingBalance: 100_000,
      inflows: [],
      assessments,
      asOf,
      horizonDays: 30,
    });
    expect(f.points).toHaveLength(31);
    expect(f.points[0]).toEqual({ date: asOf, inflow: 0, outflow: 100_000, balance: 0 });
    expect(f.firstShortfallDate).toBeNull();
    expect(f.minBalance).toBe(0);
  });

  it("flags the first shortfall date", () => {
    const assessments = assessAll([makeInvoice({ amount: 100_000 })], TEST_SETTINGS);
    const f = forecastCash({
      openingBalance: 50_000,
      inflows: [],
      assessments,
      asOf,
      horizonDays: 10,
    });
    expect(f.firstShortfallDate).toBe(asOf);
    expect(f.minBalance).toBe(-50_000);
  });

  it("schedules future invoices on their deadline and counts inflows", () => {
    const inv = makeInvoice({ invoiceDate: "2025-05-16", amount: 150_000 }); // deadline 06-30
    const f = forecastCash({
      openingBalance: 0,
      inflows: [{ date: "2025-06-25", amount: 200_000, label: "Customer receipt" }],
      assessments: assessAll([inv], TEST_SETTINGS),
      asOf,
      horizonDays: 30,
    });
    expect(f.firstShortfallDate).toBeNull();
    expect(f.totalInflow).toBe(200_000);
    expect(f.totalOutflow).toBe(150_000);
    expect(f.closingBalance).toBe(50_000);
    expect(f.points.find((p) => p.date === "2025-06-30")?.outflow).toBe(150_000);
  });

  it("detects a shortfall when receipts arrive after the payment is due", () => {
    const inv = makeInvoice({ invoiceDate: "2025-05-16", amount: 150_000 }); // deadline 06-30
    const f = forecastCash({
      openingBalance: 0,
      inflows: [{ date: "2025-07-05", amount: 200_000, label: "Late receipt" }],
      assessments: assessAll([inv], TEST_SETTINGS),
      asOf,
      horizonDays: 30,
    });
    expect(f.firstShortfallDate).toBe("2025-06-30");
    expect(f.minBalanceDate).toBe("2025-06-30");
    expect(f.closingBalance).toBe(50_000);
  });

  it("ignores inflows and outflows outside the window, and non-positive inflows", () => {
    const paid = makeInvoice({ paidAmount: 100_000, paidDate: "2025-06-01" });
    const later = makeInvoice({ invoiceDate: "2025-07-25", amount: 10_000 }); // deadline 09-08
    const f = forecastCash({
      openingBalance: 1_000,
      inflows: [
        { date: "2025-06-19", amount: 5_000, label: "before" },
        { date: "2025-08-30", amount: 5_000, label: "after" },
        { date: "2025-06-21", amount: -5, label: "negative" },
      ],
      assessments: assessAll([paid, later], TEST_SETTINGS),
      asOf,
      horizonDays: 30,
    });
    expect(f.totalInflow).toBe(0);
    expect(f.totalOutflow).toBe(0);
    expect(f.closingBalance).toBe(1_000);
  });

  it("clamps a negative horizon to a single day", () => {
    const f = forecastCash({
      openingBalance: 10,
      inflows: [],
      assessments: [],
      asOf,
      horizonDays: -5,
    });
    expect(f.points).toHaveLength(1);
  });
});

describe("summarizeByWeek", () => {
  const day = (d: number, inflow: number, outflow: number, balance: number): ForecastPoint => ({
    date: `2025-06-${String(d).padStart(2, "0")}`,
    inflow,
    outflow,
    balance,
  });

  it("sums flows per week and keeps the closing balance", () => {
    const points = Array.from({ length: 9 }, (_, i) => day(i + 1, 10, 4, 100 + i));
    expect(summarizeByWeek(points)).toEqual([
      { from: "2025-06-01", to: "2025-06-07", inflow: 70, outflow: 28, balance: 106 },
      { from: "2025-06-08", to: "2025-06-09", inflow: 20, outflow: 8, balance: 108 },
    ]);
  });

  it("supports other period lengths and empty input", () => {
    expect(summarizeByWeek([day(1, 1, 0, 1), day(2, 1, 0, 2)], 1)).toHaveLength(2);
    expect(summarizeByWeek([])).toEqual([]);
  });
});
