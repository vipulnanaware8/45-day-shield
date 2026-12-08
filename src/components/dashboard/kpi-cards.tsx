import { formatInr, formatInrCompact, formatPercent } from "@/lib/domain/money";
import type { Kpis } from "@/lib/domain/types";

interface Tile {
  label: string;
  value: string;
  full?: string;
  note: string;
  emphasis?: "critical" | "warning";
}

function tiles(k: Kpis): Tile[] {
  return [
    {
      label: "Tax at risk",
      value: formatInrCompact(k.taxAtRisk),
      full: formatInr(k.taxAtRisk),
      note: "Recoverable if overdue invoices are paid before 31 March",
      emphasis: k.taxAtRisk > 0 ? "critical" : undefined,
    },
    {
      label: "Deduction already lost (tax)",
      value: formatInrCompact(k.taxLost),
      full: formatInr(k.taxLost),
      note: "Deductible only in the year you actually pay",
      emphasis: k.taxLost > 0 ? "warning" : undefined,
    },
    {
      label: "Overdue to MSEs",
      value: formatInrCompact(k.overdueAmount),
      full: formatInr(k.overdueAmount),
      note: `${k.overdueCount} invoice${k.overdueCount === 1 ? "" : "s"} past the legal deadline`,
    },
    {
      label: "Due in the next week",
      value: formatInrCompact(k.dueSoonAmount),
      full: formatInr(k.dueSoonAmount),
      note: `${k.dueSoonCount} invoice${k.dueSoonCount === 1 ? "" : "s"}`,
    },
    {
      label: "Sec 16 interest accrued",
      value: formatInrCompact(k.interestAccrued),
      full: formatInr(k.interestAccrued),
      note: "Payable to suppliers and never tax-deductible",
    },
    {
      label: "On-time payment rate",
      value: k.complianceScore === null ? "—" : formatPercent(k.complianceScore, 0),
      note: `Across ${k.coveredCount} invoice${k.coveredCount === 1 ? "" : "s"} covered by 43B(h)`,
    },
  ];
}

const EMPHASIS = {
  critical: "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950",
  warning: "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950",
} as const;

export function KpiCards({ kpis }: { kpis: Kpis }) {
  return (
    <section aria-labelledby="kpi-heading">
      <h2 id="kpi-heading" className="sr-only">
        Key figures
      </h2>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles(kpis).map((t) => (
          <div
            key={t.label}
            className={`rounded-xl border p-5 ${
              t.emphasis ? EMPHASIS[t.emphasis] : "border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <dt className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{t.label}</dt>
            <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
              {t.full ? (
                <>
                  <span aria-hidden="true">{t.value}</span>
                  <span className="sr-only">{t.full}</span>
                </>
              ) : (
                t.value
              )}
            </dd>
            <dd className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{t.note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
