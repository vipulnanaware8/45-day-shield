import { assessAll } from "@/lib/domain/assess";
import { forecastCash } from "@/lib/domain/forecast";
import { computeKpis } from "@/lib/domain/kpis";
import { oldestFirstPlan, planPayments } from "@/lib/domain/optimizer";
import { invoiceSchema } from "@/lib/domain/schemas";
import { buildSampleData } from "./sample-data";

/** The demo must tell the same story whatever day it is opened — test across the year. */
const DATES = ["2025-04-02", "2025-06-20", "2025-09-15", "2025-12-08", "2026-03-20"];

describe.each(DATES)("sample data as of %s", (asOf) => {
  const data = buildSampleData(asOf);
  const assessments = assessAll(data.invoices, data.settings);
  const kpis = computeKpis(assessments);

  it("contains only valid invoices with unique ids", () => {
    for (const inv of data.invoices) expect(invoiceSchema.safeParse(inv).success).toBe(true);
    expect(new Set(data.invoices.map((i) => i.id)).size).toBe(data.invoices.length);
    expect(data.invoices.length).toBeGreaterThanOrEqual(40);
  });

  it("covers every status", () => {
    const statuses = new Set(assessments.map((a) => a.status));
    for (const s of [
      "PAID_ON_TIME",
      "PAID_LATE",
      "OVERDUE",
      "DUE_SOON",
      "OPEN",
      "NOT_APPLICABLE",
    ]) {
      expect(statuses).toContain(s);
    }
  });

  it("shows tax at stake and interest", () => {
    expect(kpis.taxAtRisk + kpis.taxLost).toBeGreaterThan(0);
    expect(kpis.interestAccrued).toBeGreaterThan(0);
  });

  it("shows a cash shortfall within 30 days", () => {
    const f = forecastCash({
      openingBalance: data.openingBalance,
      inflows: data.inflows,
      assessments,
      asOf,
      horizonDays: 30,
    });
    expect(f.firstShortfallDate).not.toBeNull();
  });

  it("Pay-First beats oldest-first for a ₹5 lakh budget", () => {
    const smart = planPayments(assessments, 500_000, data.settings);
    const baseline = oldestFirstPlan(assessments, 500_000, data.settings);
    expect(smart.totalBenefit).toBeGreaterThan(baseline.totalBenefit);
  });
});
