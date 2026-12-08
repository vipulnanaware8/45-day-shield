"use client";

import { Download, Printer, TrendingUp } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useStore } from "@/components/store-provider";
import { TableScroll } from "@/components/ui/table-scroll";
import { EmptyState, LoadingState } from "@/components/ui/page-states";
import { StatusBadge } from "@/components/ui/status-badge";
import { INPUT_CLASS, SECONDARY_BUTTON } from "@/components/ui/styles";
import { INTEREST_RATE_MULTIPLIER } from "@/lib/domain/constants";
import { formatDate } from "@/lib/domain/dates";
import { formatInr, formatPercent, parseRupees } from "@/lib/domain/money";
import { type PaymentPlan, oldestFirstPlan, planPayments } from "@/lib/domain/optimizer";
import { downloadText } from "@/lib/services/download";
import { planToCsv } from "@/lib/services/exports";

const HORIZONS = [14, 30, 60] as const;
const DEFAULT_BUDGET = "5,00,000";

function PlanSummary({
  title,
  plan,
  highlight,
}: {
  title: string;
  plan: PaymentPlan;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-5 ${highlight ? "border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950" : "border-zinc-200 dark:border-zinc-800"}`}
    >
      <h3 className="font-semibold">{title}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-zinc-700 dark:text-zinc-300">Tax deduction protected</dt>
          <dd className="text-2xl font-semibold tabular-nums">{formatInr(plan.taxProtected)}</dd>
        </div>
        <div>
          <dt className="text-zinc-700 dark:text-zinc-300">Sec 16 interest avoided</dt>
          <dd className="text-2xl font-semibold tabular-nums">{formatInr(plan.interestAvoided)}</dd>
        </div>
        <div>
          <dt className="text-zinc-700 dark:text-zinc-300">Cash used</dt>
          <dd className="font-medium tabular-nums">{formatInr(plan.allocated)}</dd>
        </div>
        <div>
          <dt className="text-zinc-700 dark:text-zinc-300">Invoices paid</dt>
          <dd className="font-medium tabular-nums">{plan.lines.length}</dd>
        </div>
      </dl>
    </div>
  );
}

export function PlanView() {
  const { data, ready, assessments } = useStore();
  const budgetId = useId();
  const budgetHint = useId();
  const budgetError = useId();
  const horizonId = useId();
  const [budgetText, setBudgetText] = useState(DEFAULT_BUDGET);
  const [horizon, setHorizon] = useState<number>(30);

  const budget = parseRupees(budgetText);
  const settings = data.settings;

  const plans = useMemo(() => {
    if (budget === null) return null;
    return {
      smart: planPayments(assessments, budget, settings, horizon),
      baseline: oldestFirstPlan(assessments, budget, settings, horizon),
    };
  }, [assessments, budget, settings, horizon]);

  if (!ready) return <LoadingState />;
  if (data.invoices.length === 0) {
    return (
      <EmptyState title="No invoices to plan">
        <p>Load sample data or import invoices to build a Pay-First Plan.</p>
      </EmptyState>
    );
  }

  const gain = plans ? plans.smart.totalBenefit - plans.baseline.totalBenefit : 0;
  const gainPct =
    plans && plans.baseline.totalBenefit > 0 ? gain / plans.baseline.totalBenefit : null;

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="inputs" className="no-print flex flex-wrap items-end gap-6">
        <h2 id="inputs" className="sr-only">
          Plan inputs
        </h2>
        <div className="flex flex-col gap-1">
          <label htmlFor={budgetId} className="text-sm font-medium">
            Cash available to pay suppliers (₹)
          </label>
          <input
            id={budgetId}
            inputMode="decimal"
            value={budgetText}
            onChange={(e) => setBudgetText(e.target.value)}
            aria-invalid={budget === null ? true : undefined}
            aria-describedby={`${budgetHint}${budget === null ? ` ${budgetError}` : ""}`}
            className={`${INPUT_CLASS} w-56 text-lg`}
          />
          <p id={budgetHint} className="text-xs text-zinc-600 dark:text-zinc-400">
            e.g. 5,00,000. Partial payments are allowed.
          </p>
          {budget === null && (
            <p id={budgetError} className="text-sm font-medium text-red-700 dark:text-red-400">
              Enter a positive amount in rupees.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={horizonId} className="text-sm font-medium">
            Planning horizon
          </label>
          <select
            id={horizonId}
            value={horizon}
            onChange={(e) => setHorizon(Number(e.target.value))}
            className={INPUT_CLASS}
          >
            {HORIZONS.map((h) => (
              <option key={h} value={h}>
                Next {h} days
              </option>
            ))}
          </select>
        </div>
      </section>

      {plans && (
        <>
          <section aria-labelledby="compare" className="flex flex-col gap-4">
            <h2 id="compare" className="text-xl font-semibold">
              Smart plan vs paying oldest invoices first
            </h2>
            <p role="status" aria-live="polite" className="flex items-start gap-2 text-sm">
              <TrendingUp aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {gain > 0 ? (
                  <>
                    With the same {formatInr(plans.smart.budget)}, the Pay-First Plan protects{" "}
                    <strong>{formatInr(gain)} more</strong>
                    {gainPct !== null ? ` (+${formatPercent(gainPct, 0)})` : ""} than paying the
                    oldest invoices first.
                  </>
                ) : plans.smart.lines.length === 0 ? (
                  "No covered invoice needs payment within this horizon — nothing is at risk."
                ) : (
                  "Paying oldest-first happens to be just as good for this budget."
                )}
              </span>
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <PlanSummary title="Pay-First Plan (optimised)" plan={plans.smart} highlight />
              <PlanSummary title="Oldest invoices first (typical practice)" plan={plans.baseline} />
            </div>
          </section>

          <section aria-labelledby="plan-table" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="plan-table" className="text-xl font-semibold">
                Pay these invoices, in this order
              </h2>
              <div className="no-print flex gap-2">
                <button
                  type="button"
                  className={SECONDARY_BUTTON}
                  disabled={plans.smart.lines.length === 0}
                  onClick={() =>
                    downloadText("pay-first-plan.csv", planToCsv(plans.smart), "text/csv")
                  }
                >
                  <Download aria-hidden="true" className="h-4 w-4" />
                  Export CSV
                </button>
                <button type="button" className={SECONDARY_BUTTON} onClick={() => window.print()}>
                  <Printer aria-hidden="true" className="h-4 w-4" />
                  Print
                </button>
              </div>
            </div>
            <TableScroll label="Payment plan table">
              <table className="w-full min-w-[860px] text-left text-sm">
                <caption className="sr-only">
                  Pay-First Plan: invoices to pay in priority order with the amount to pay now
                </caption>
                <thead className="bg-zinc-50 dark:bg-zinc-900">
                  <tr>
                    <th scope="col" className="px-3 py-2">
                      #
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Supplier / invoice
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Deadline
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Outstanding
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Pay now
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Tax protected
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Interest avoided
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {plans.smart.lines.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-3 py-8 text-center">
                        Nothing to pay within the selected horizon.
                      </td>
                    </tr>
                  )}
                  {plans.smart.lines.map((l, i) => (
                    <tr
                      key={l.assessment.invoice.id}
                      className="border-t border-zinc-200 dark:border-zinc-800"
                    >
                      <td className="px-3 py-2 tabular-nums">{i + 1}</td>
                      <th scope="row" className="px-3 py-2 font-normal">
                        <span className="block font-medium">
                          {l.assessment.invoice.supplierName}
                        </span>
                        <span className="block text-xs text-zinc-600 dark:text-zinc-400">
                          {l.assessment.invoice.invoiceNo}
                        </span>
                      </th>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {formatDate(l.assessment.deadline)}
                      </td>
                      <td className="px-3 py-2">
                        <StatusBadge status={l.assessment.status} />
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatInr(l.assessment.outstanding)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">
                        {formatInr(l.pay)}
                        {l.pay < l.assessment.outstanding && (
                          <span className="block text-xs font-normal text-zinc-600 dark:text-zinc-400">
                            partial
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatInr(l.taxProtected)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatInr(l.interestAvoided)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
            {plans.smart.unallocated > 0 && plans.smart.lines.length > 0 && (
              <p className="text-sm text-zinc-700 dark:text-zinc-300">
                {formatInr(plans.smart.unallocated)} of your budget is not needed for MSE compliance
                in this horizon.
              </p>
            )}
          </section>

          <details className="no-print rounded-xl border border-zinc-200 p-5 text-sm dark:border-zinc-800">
            <summary className="cursor-pointer font-semibold">How the plan is calculated</summary>
            <div className="mt-3 flex flex-col gap-2 text-zinc-700 dark:text-zinc-300">
              <p>
                Each rupee paid to an invoice earns a benefit: the tax deduction it protects under
                the late-payment disallowance (your tax rate, if the deadline falls within the
                horizon and the deduction is not already lost) plus the Section 16 interest it stops
                accruing ({formatPercent(INTEREST_RATE_MULTIPLIER * settings.bankRate, 2)} a year,
                compounded monthly).
              </p>
              <p>
                Because benefits are linear and partial payments are allowed, this is a fractional
                knapsack problem: paying invoices in order of benefit per rupee is provably optimal.
                Medium enterprises, traders and unregistered suppliers carry no tax benefit and are
                left for your normal payment run.
              </p>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
