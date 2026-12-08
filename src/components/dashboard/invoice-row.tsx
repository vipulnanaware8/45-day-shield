import { StatusBadge } from "@/components/ui/status-badge";
import { explainStatus } from "@/lib/domain/assess";
import { COVERAGE_EXPLANATION } from "@/lib/domain/coverage";
import { formatDate } from "@/lib/domain/dates";
import { formatInr } from "@/lib/domain/money";
import type { Assessment } from "@/lib/domain/types";
import { taxAtStake } from "@/lib/services/table";
import { InvoiceActions } from "./invoice-actions";

function daysLeftText(a: Assessment): string {
  if (a.outstanding <= 0) return "—";
  if (a.daysRemaining < 0) return `${-a.daysRemaining} late`;
  return String(a.daysRemaining);
}

interface InvoiceRowProps {
  assessment: Assessment;
  onMarkPaid: (a: Assessment) => void;
  onDelete: (a: Assessment) => void;
}

/** One invoice with its deadline, exposure, explained status and row actions. */
export function InvoiceRow({ assessment: a, onMarkPaid, onDelete }: InvoiceRowProps) {
  return (
    <tr key={a.invoice.id} className="border-t border-zinc-200 align-top dark:border-zinc-800">
      <th scope="row" className="px-3 py-2 font-normal">
        <span className="block font-medium">{a.invoice.supplierName}</span>
        <span className="block text-xs text-zinc-600 dark:text-zinc-400">
          {a.invoice.invoiceNo}
        </span>
      </th>
      <td className="px-3 py-2 whitespace-nowrap">{formatDate(a.invoice.invoiceDate)}</td>
      <td className="px-3 py-2 whitespace-nowrap">
        {formatDate(a.deadline)}
        <span className="block text-xs text-zinc-600 dark:text-zinc-400">
          {a.creditDays}-day limit
        </span>
      </td>
      <td
        className={`px-3 py-2 text-right tabular-nums ${a.status === "OVERDUE" ? "font-semibold text-red-800 dark:text-red-300" : ""}`}
      >
        {daysLeftText(a)}
      </td>
      <td className="px-3 py-2 text-right tabular-nums">{formatInr(a.outstanding)}</td>
      <td className="px-3 py-2 text-right tabular-nums">
        {taxAtStake(a) > 0 ? formatInr(taxAtStake(a)) : "—"}
      </td>
      <td className="px-3 py-2 text-right tabular-nums">
        {a.interestAccrued > 0 ? formatInr(a.interestAccrued) : "—"}
      </td>
      <td className="px-3 py-2">
        <StatusBadge status={a.status} />
        <details className="mt-1 max-w-xs text-xs">
          <summary className="cursor-pointer text-emerald-800 dark:text-emerald-400">Why?</summary>
          <p className="mt-1 text-zinc-700 dark:text-zinc-300">{explainStatus(a)}</p>
          {!a.covered && (
            <p className="mt-1 text-zinc-700 dark:text-zinc-300">
              {COVERAGE_EXPLANATION[a.reason]}
            </p>
          )}
        </details>
      </td>
      <td className="px-3 py-2">
        <InvoiceActions assessment={a} onMarkPaid={onMarkPaid} onDelete={onDelete} />
      </td>
    </tr>
  );
}
