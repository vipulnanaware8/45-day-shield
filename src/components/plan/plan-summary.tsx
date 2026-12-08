import { formatInr } from "@/lib/domain/money";
import type { PaymentPlan } from "@/lib/domain/optimizer";

interface PlanSummaryProps {
  title: string;
  plan: PaymentPlan;
  highlight?: boolean;
}

const CARD = "rounded-xl border p-5";
const HIGHLIGHT = "border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950";
const PLAIN = "border-zinc-200 dark:border-zinc-800";

/** Headline figures for one payment strategy. */
export function PlanSummary({ title, plan, highlight = false }: PlanSummaryProps) {
  const figures = [
    { label: "Tax deduction protected", value: formatInr(plan.taxProtected), large: true },
    { label: "Sec 16 interest avoided", value: formatInr(plan.interestAvoided), large: true },
    { label: "Cash used", value: formatInr(plan.allocated), large: false },
    { label: "Invoices paid", value: String(plan.lines.length), large: false },
  ];
  return (
    <div className={`${CARD} ${highlight ? HIGHLIGHT : PLAIN}`}>
      <h3 className="font-semibold">{title}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        {figures.map((f) => (
          <div key={f.label}>
            <dt className="text-zinc-700 dark:text-zinc-300">{f.label}</dt>
            <dd className={`tabular-nums ${f.large ? "text-2xl font-semibold" : "font-medium"}`}>
              {f.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
