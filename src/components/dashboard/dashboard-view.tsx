"use client";

import { AlertTriangle, ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo } from "react";
import { useStore } from "@/components/store-provider";
import { EmptyState, LoadingState } from "@/components/ui/page-states";
import { formatDate, fyEndFor, fyLabel } from "@/lib/domain/dates";
import { dueByWeek, exposureBySupplier } from "@/lib/domain/kpis";
import { formatInr } from "@/lib/domain/money";
import { InvoiceTable } from "./invoice-table";
import { KpiCards } from "./kpi-cards";

const chartFallback = () => (
  <div className="h-96 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
);

// Recharts is only needed once data exists — keep it out of the initial bundle.
const TaxBySupplierChart = dynamic(() => import("./charts").then((m) => m.TaxBySupplierChart), {
  ssr: false,
  loading: chartFallback,
});
const DueByWeekChart = dynamic(() => import("./charts").then((m) => m.DueByWeekChart), {
  ssr: false,
  loading: chartFallback,
});

export function DashboardView() {
  const { data, ready, assessments, kpis } = useStore();
  const asOf = data.settings.asOf;
  const suppliers = useMemo(() => exposureBySupplier(assessments), [assessments]);
  const weeks = useMemo(() => dueByWeek(assessments, asOf), [assessments, asOf]);

  if (!ready) return <LoadingState />;

  if (data.invoices.length === 0) {
    return (
      <EmptyState title="No invoices yet">
        <p>
          Load the sample dataset of a Pune auto-component manufacturer, or upload your own purchase
          invoices as a CSV.
        </p>
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <p className="text-sm text-zinc-700 dark:text-zinc-300">
        As of <strong>{formatDate(asOf)}</strong> · {fyLabel(asOf)} · {data.invoices.length}{" "}
        invoices, {kpis.coveredCount} covered by the 45-day rule.{" "}
        <Link
          href="/settings"
          className="font-medium text-emerald-800 underline dark:text-emerald-400"
        >
          Change date or rates
        </Link>
      </p>

      {kpis.taxAtRisk > 0 && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-300 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-red-800 dark:bg-red-950"
        >
          <p className="flex items-start gap-2">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-300"
            />
            <span>
              <strong>{formatInr(kpis.taxAtRisk)}</strong> of tax can still be saved by paying{" "}
              {formatInr(kpis.recoverableAmount)} of overdue MSE invoices before{" "}
              {formatDate(fyEndFor(asOf))}.
            </span>
          </p>
          <Link
            href="/plan"
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
          >
            Build a Pay-First Plan
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      )}

      <KpiCards kpis={kpis} />

      <section aria-labelledby="charts-heading">
        <h2 id="charts-heading" className="sr-only">
          Charts
        </h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <TaxBySupplierChart rows={suppliers} />
          <DueByWeekChart buckets={weeks} />
        </div>
      </section>

      <InvoiceTable assessments={assessments} />
    </div>
  );
}
