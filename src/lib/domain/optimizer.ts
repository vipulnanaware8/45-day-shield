import { DEFAULT_PLAN_HORIZON_DAYS } from "./constants";
import { addDays } from "./dates";
import { section16Interest } from "./interest";
import { roundMoney } from "./money";
import type { Assessment, Settings } from "./types";

/** Benefit of paying ₹1 of an invoice now, over the planning horizon. */
export interface PerRupeeBenefit {
  tax: number;
  interest: number;
}

export interface PlanLine {
  assessment: Assessment;
  pay: number;
  taxProtected: number;
  interestAvoided: number;
}

export interface PaymentPlan {
  budget: number;
  allocated: number;
  unallocated: number;
  taxProtected: number;
  interestAvoided: number;
  totalBenefit: number;
  lines: PlanLine[];
}

const PROBE_PRINCIPAL = 100_000;

/**
 * Per-rupee benefit of paying an invoice today instead of not paying it within the horizon.
 *
 * - **Tax:** the deduction is protected (taxRate per rupee) when the invoice is covered, its
 *   disallowance is not already locked, and its deadline falls within the horizon or has passed.
 * - **Interest:** Sec 16 interest that would accrue between today and the horizon end.
 */
export function perRupeeBenefit(
  a: Assessment,
  settings: Settings,
  horizonDays: number = DEFAULT_PLAN_HORIZON_DAYS,
): PerRupeeBenefit {
  if (!a.covered || a.outstanding <= 0) return { tax: 0, interest: 0 };
  const horizonEnd = addDays(settings.asOf, horizonDays);
  const locked = settings.asOf > a.deadline && settings.asOf > a.expenseFyEnd;
  const deadlineInHorizon = a.deadline <= horizonEnd;
  const tax = !locked && deadlineInHorizon ? settings.taxRate : 0;
  const future = section16Interest(PROBE_PRINCIPAL, a.deadline, horizonEnd, settings.bankRate);
  const now = section16Interest(PROBE_PRINCIPAL, a.deadline, settings.asOf, settings.bankRate);
  return { tax, interest: (future - now) / PROBE_PRINCIPAL };
}

function allocate(
  ordered: readonly Assessment[],
  budget: number,
  benefitOf: (a: Assessment) => PerRupeeBenefit,
): PaymentPlan {
  const safeBudget = Number.isFinite(budget) && budget > 0 ? roundMoney(budget) : 0;
  let remaining = safeBudget;
  const lines: PlanLine[] = [];
  let taxProtected = 0;
  let interestAvoided = 0;

  for (const a of ordered) {
    if (remaining <= 0) break;
    const pay = roundMoney(Math.min(remaining, a.outstanding));
    if (pay <= 0) continue;
    const b = benefitOf(a);
    const line: PlanLine = {
      assessment: a,
      pay,
      taxProtected: roundMoney(pay * b.tax),
      interestAvoided: roundMoney(pay * b.interest),
    };
    lines.push(line);
    taxProtected += line.taxProtected;
    interestAvoided += line.interestAvoided;
    remaining = roundMoney(remaining - pay);
  }

  return {
    budget: safeBudget,
    allocated: roundMoney(safeBudget - remaining),
    unallocated: remaining,
    taxProtected: roundMoney(taxProtected),
    interestAvoided: roundMoney(interestAvoided),
    totalBenefit: roundMoney(taxProtected + interestAvoided),
    lines,
  };
}

/**
 * Pay-First Plan: allocates a cash budget across open invoices to maximise
 * (tax deduction protected + Sec 16 interest avoided) within the horizon.
 *
 * Benefit is linear in the amount paid and partial payments are allowed, so this is a
 * fractional knapsack problem. Greedy allocation by descending benefit density is
 * provably optimal for it. Ties are broken by the earliest deadline. Runs in O(n log n).
 */
export function planPayments(
  assessments: readonly Assessment[],
  budget: number,
  settings: Settings,
  horizonDays: number = DEFAULT_PLAN_HORIZON_DAYS,
): PaymentPlan {
  const scored = assessments
    .map((a) => {
      const b = perRupeeBenefit(a, settings, horizonDays);
      return { a, b, density: b.tax + b.interest };
    })
    .filter((x) => x.density > 0);

  scored.sort(
    (x, y) =>
      y.density - x.density ||
      x.a.deadline.localeCompare(y.a.deadline) ||
      x.a.invoice.invoiceDate.localeCompare(y.a.invoice.invoiceDate),
  );

  const benefitMap = new Map(scored.map((x) => [x.a, x.b]));
  return allocate(
    scored.map((x) => x.a),
    budget,
    (a) => benefitMap.get(a) ?? { tax: 0, interest: 0 },
  );
}

/**
 * Baseline most accounts teams use today: pay the oldest invoices first, regardless of
 * supplier category. Used to show how much more the optimised plan protects.
 */
export function oldestFirstPlan(
  assessments: readonly Assessment[],
  budget: number,
  settings: Settings,
  horizonDays: number = DEFAULT_PLAN_HORIZON_DAYS,
): PaymentPlan {
  const ordered = assessments
    .filter((a) => a.outstanding > 0)
    .slice()
    .sort(
      (x, y) =>
        x.invoice.invoiceDate.localeCompare(y.invoice.invoiceDate) ||
        x.invoice.invoiceNo.localeCompare(y.invoice.invoiceNo),
    );
  return allocate(ordered, budget, (a) => perRupeeBenefit(a, settings, horizonDays));
}

/** How much more benefit `smart` delivers than `baseline`, absolute and relative. */
export function comparePlans(
  smart: PaymentPlan,
  baseline: PaymentPlan,
): { gain: number; gainPct: number | null } {
  const gain = roundMoney(smart.totalBenefit - baseline.totalBenefit);
  return { gain, gainPct: baseline.totalBenefit > 0 ? gain / baseline.totalBenefit : null };
}
