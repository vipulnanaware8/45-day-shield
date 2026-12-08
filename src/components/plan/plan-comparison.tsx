import { TrendingUp } from "lucide-react";
import { formatInr, formatPercent } from "@/lib/domain/money";
import { type PaymentPlan, comparePlans } from "@/lib/domain/optimizer";
import { PlanSummary } from "./plan-summary";

function verdict(smart: PaymentPlan, baseline: PaymentPlan) {
  const { gain, gainPct } = comparePlans(smart, baseline);
  if (gain > 0) {
    return (
      <>
        With the same {formatInr(smart.budget)}, the Pay-First Plan protects{" "}
        <strong>{formatInr(gain)} more</strong>
        {gainPct !== null ? ` (+${formatPercent(gainPct, 0)})` : ""} than paying the oldest invoices
        first.
      </>
    );
  }
  if (smart.lines.length === 0) {
    return "No covered invoice needs payment within this horizon — nothing is at risk.";
  }
  return "Paying oldest-first happens to be just as good for this budget.";
}

/** Side-by-side comparison of the optimised plan and the oldest-first baseline. */
export function PlanComparison({ smart, baseline }: { smart: PaymentPlan; baseline: PaymentPlan }) {
  return (
    <section aria-labelledby="compare" className="flex flex-col gap-4">
      <h2 id="compare" className="text-xl font-semibold">
        Smart plan vs paying oldest invoices first
      </h2>
      <p role="status" aria-live="polite" className="flex items-start gap-2 text-sm">
        <TrendingUp aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{verdict(smart, baseline)}</span>
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <PlanSummary title="Pay-First Plan (optimised)" plan={smart} highlight />
        <PlanSummary title="Oldest invoices first (typical practice)" plan={baseline} />
      </div>
    </section>
  );
}
