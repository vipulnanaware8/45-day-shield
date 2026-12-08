import { INTEREST_RATE_MULTIPLIER } from "@/lib/domain/constants";
import { formatPercent } from "@/lib/domain/money";

/** Plain-language explanation of the optimisation method. */
export function PlanExplainer({ bankRate }: { bankRate: number }) {
  return (
    <details className="no-print rounded-xl border border-zinc-200 p-5 text-sm dark:border-zinc-800">
      <summary className="cursor-pointer font-semibold">How the plan is calculated</summary>
      <div className="mt-3 flex flex-col gap-2 text-zinc-700 dark:text-zinc-300">
        <p>
          Each rupee paid to an invoice earns a benefit: the tax deduction it protects under the
          late-payment disallowance (your tax rate, if the deadline falls within the horizon and the
          deduction is not already lost) plus the Section 16 interest it stops accruing (
          {formatPercent(INTEREST_RATE_MULTIPLIER * bankRate, 2)} a year, compounded monthly).
        </p>
        <p>
          Because benefits are linear and partial payments are allowed, this is a fractional
          knapsack problem: paying invoices in order of benefit per rupee is provably optimal.
          Medium enterprises, traders and unregistered suppliers carry no tax benefit and are left
          for your normal payment run.
        </p>
      </div>
    </details>
  );
}
