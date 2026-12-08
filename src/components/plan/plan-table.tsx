import { Download, Printer } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { SECONDARY_BUTTON } from "@/components/ui/styles";
import { CELL, type Column, NUM_CELL, NameCell, ROW, TableHeader } from "@/components/ui/table";
import { TableScroll } from "@/components/ui/table-scroll";
import { formatDate } from "@/lib/domain/dates";
import { formatInr } from "@/lib/domain/money";
import type { PlanLine, PaymentPlan } from "@/lib/domain/optimizer";
import { downloadText } from "@/lib/services/download";
import { planToCsv } from "@/lib/services/exports";

const COLUMNS: readonly Column[] = [
  { label: "#" },
  { label: "Supplier / invoice" },
  { label: "Deadline" },
  { label: "Status" },
  { label: "Outstanding", numeric: true },
  { label: "Pay now", numeric: true },
  { label: "Tax protected", numeric: true },
  { label: "Interest avoided", numeric: true },
];

function PlanRow({ line, rank }: { line: PlanLine; rank: number }) {
  const { invoice, deadline, status, outstanding } = line.assessment;
  return (
    <tr className={ROW}>
      <td className={`${CELL} tabular-nums`}>{rank}</td>
      <NameCell name={invoice.supplierName} detail={invoice.invoiceNo} />
      <td className={`${CELL} whitespace-nowrap`}>{formatDate(deadline)}</td>
      <td className={CELL}>
        <StatusBadge status={status} />
      </td>
      <td className={NUM_CELL}>{formatInr(outstanding)}</td>
      <td className={`${NUM_CELL} font-semibold`}>
        {formatInr(line.pay)}
        {line.pay < outstanding && (
          <span className="block text-xs font-normal text-zinc-600 dark:text-zinc-400">
            partial
          </span>
        )}
      </td>
      <td className={NUM_CELL}>{formatInr(line.taxProtected)}</td>
      <td className={NUM_CELL}>{formatInr(line.interestAvoided)}</td>
    </tr>
  );
}

/** The ordered list of payments to make, with export and print actions. */
export function PlanTable({ plan }: { plan: PaymentPlan }) {
  const empty = plan.lines.length === 0;
  return (
    <section aria-labelledby="plan-table" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="plan-table" className="text-xl font-semibold">
          Pay these invoices, in this order
        </h2>
        <div className="no-print flex gap-2">
          <button
            type="button"
            className={SECONDARY_BUTTON}
            disabled={empty}
            onClick={() => downloadText("pay-first-plan.csv", planToCsv(plan), "text/csv")}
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
          <TableHeader columns={COLUMNS} />
          <tbody>
            {empty && (
              <tr>
                <td colSpan={COLUMNS.length} className="px-3 py-8 text-center">
                  Nothing to pay within the selected horizon.
                </td>
              </tr>
            )}
            {plan.lines.map((line, i) => (
              <PlanRow key={line.assessment.invoice.id} line={line} rank={i + 1} />
            ))}
          </tbody>
        </table>
      </TableScroll>
      {plan.unallocated > 0 && !empty && (
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          {formatInr(plan.unallocated)} of your budget is not needed for MSE compliance in this
          horizon.
        </p>
      )}
    </section>
  );
}
