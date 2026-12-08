import { assessAll, assessInvoice } from "./assess";
import { comparePlans, oldestFirstPlan, perRupeeBenefit, planPayments } from "./optimizer";
import type { PaymentPlan } from "./optimizer";
import { TEST_SETTINGS, makeInvoice, seededRandom } from "./test-utils";
import type { Invoice } from "./types";

// asOf 2025-06-20, horizon 30 days → horizon end 2025-07-20
const overdue = makeInvoice({ invoiceNo: "A-OVERDUE", amount: 100_000 }); // deadline 06-15
const notCovered = makeInvoice({
  invoiceNo: "B-MEDIUM",
  invoiceDate: "2025-04-01",
  amount: 200_000,
  msmeCategory: "MEDIUM",
});
const farFuture = makeInvoice({ invoiceNo: "C-FUTURE", invoiceDate: "2025-06-19", amount: 50_000 }); // deadline 08-03
const locked = makeInvoice({ invoiceNo: "D-LOCKED", invoiceDate: "2025-02-01", amount: 100_000 }); // FY closed
const dueSoon = makeInvoice({ invoiceNo: "E-SOON", invoiceDate: "2025-05-15", amount: 60_000 }); // deadline 06-29

const all = assessAll([overdue, notCovered, farFuture, locked, dueSoon], TEST_SETTINGS);
const names = (lines: { assessment: { invoice: Invoice } }[]) =>
  lines.map((l) => l.assessment.invoice.invoiceNo);

describe("perRupeeBenefit", () => {
  it("is zero for uncovered or fully paid invoices", () => {
    expect(perRupeeBenefit(all[1]!, TEST_SETTINGS)).toEqual({ tax: 0, interest: 0 });
    const paid = assessInvoice(
      makeInvoice({ paidAmount: 100_000, paidDate: "2025-05-05" }),
      TEST_SETTINGS,
    );
    expect(perRupeeBenefit(paid, TEST_SETTINGS)).toEqual({ tax: 0, interest: 0 });
  });
  it("gives tax + interest for overdue invoices in an open FY", () => {
    const b = perRupeeBenefit(all[0]!, TEST_SETTINGS);
    expect(b.tax).toBe(0.25);
    expect(b.interest).toBeGreaterThan(0);
  });
  it("gives no tax benefit outside the horizon", () => {
    expect(perRupeeBenefit(all[2]!, TEST_SETTINGS).tax).toBe(0);
  });
  it("gives interest-only benefit once the deduction is locked", () => {
    const b = perRupeeBenefit(all[3]!, TEST_SETTINGS);
    expect(b.tax).toBe(0);
    expect(b.interest).toBeGreaterThan(0);
  });
});

describe("planPayments", () => {
  it("returns an empty plan for a zero, negative or invalid budget", () => {
    for (const budget of [0, -100, Number.NaN, Number.POSITIVE_INFINITY]) {
      const plan = planPayments(all, budget, TEST_SETTINGS);
      expect(plan.lines).toHaveLength(0);
      expect(plan.budget).toBe(0);
    }
  });

  it("prioritises overdue, then due-soon, then interest-only, and skips non-covered", () => {
    const plan = planPayments(all, 10_000_000, TEST_SETTINGS);
    expect(names(plan.lines)).toEqual(["A-OVERDUE", "E-SOON", "D-LOCKED"]);
    expect(plan.allocated).toBe(260_000);
    expect(plan.unallocated).toBe(10_000_000 - 260_000);
    expect(plan.taxProtected).toBe(40_000);
  });

  it("pays partially when the budget runs out", () => {
    const plan = planPayments(all, 30_000, TEST_SETTINGS);
    expect(plan.lines).toHaveLength(1);
    expect(plan.lines[0]!.pay).toBe(30_000);
    expect(plan.taxProtected).toBe(7_500);
    expect(plan.allocated).toBe(30_000);
    expect(plan.unallocated).toBe(0);
  });

  it("protects more than paying oldest-first", () => {
    const smart = planPayments(all, 100_000, TEST_SETTINGS);
    const baseline = oldestFirstPlan(all, 100_000, TEST_SETTINGS);
    expect(names(baseline.lines)).toEqual(["D-LOCKED"]);
    expect(smart.taxProtected).toBe(25_000);
    expect(baseline.taxProtected).toBe(0);
    expect(smart.totalBenefit).toBeGreaterThan(baseline.totalBenefit);
  });

  it("is never worse than oldest-first and never exceeds the budget (randomised)", () => {
    const rand = seededRandom(7);
    for (let trial = 0; trial < 50; trial += 1) {
      const invoices = Array.from({ length: 25 }, () =>
        makeInvoice({
          invoiceDate: `2025-0${1 + Math.floor(rand() * 6)}-${String(1 + Math.floor(rand() * 28)).padStart(2, "0")}`,
          amount: Math.round(rand() * 500_000) + 1_000,
          msmeCategory: rand() < 0.3 ? "MEDIUM" : "MICRO",
          hasWrittenAgreement: rand() < 0.7,
        }),
      );
      const assessments = assessAll(invoices, TEST_SETTINGS);
      const budget = Math.round(rand() * 3_000_000);
      const smart = planPayments(assessments, budget, TEST_SETTINGS);
      const baseline = oldestFirstPlan(assessments, budget, TEST_SETTINGS);
      const paid = smart.lines.reduce((s, l) => s + l.pay, 0);
      expect(paid).toBeLessThanOrEqual(budget + 0.01);
      expect(smart.totalBenefit).toBeGreaterThanOrEqual(baseline.totalBenefit - 1);
    }
  });
});

describe("comparePlans", () => {
  const plan = (totalBenefit: number) => ({ totalBenefit }) as PaymentPlan;
  it("reports absolute and relative gain over the baseline", () => {
    expect(comparePlans(plan(150), plan(100))).toEqual({ gain: 50, gainPct: 0.5 });
  });
  it("has no relative gain when the baseline protects nothing", () => {
    expect(comparePlans(plan(80), plan(0))).toEqual({ gain: 80, gainPct: null });
  });
  it("is zero when both plans are equal", () => {
    expect(comparePlans(plan(42), plan(42)).gain).toBe(0);
  });
});
