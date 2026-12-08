"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, CalendarDays, Undo2 } from "lucide-react";
import { useDeferredValue, useId, useMemo, useState } from "react";
import { useStore } from "@/components/store-provider";
import { TableScroll } from "@/components/ui/table-scroll";
import { StatusBadge, STATUS_META } from "@/components/ui/status-badge";
import { INPUT_CLASS, SECONDARY_BUTTON } from "@/components/ui/styles";
import { explainStatus } from "@/lib/domain/assess";
import { COVERAGE_EXPLANATION } from "@/lib/domain/coverage";
import { formatDate } from "@/lib/domain/dates";
import { formatInr } from "@/lib/domain/money";
import type { Assessment, Invoice, Status } from "@/lib/domain/types";
import { deadlinesToIcs, upcomingDeadlines } from "@/lib/services/calendar";
import { downloadText } from "@/lib/services/download";
import {
  DEFAULT_QUERY,
  type SortKey,
  type StatusFilter,
  type TableQuery,
  paginate,
  queryAssessments,
  taxAtStake,
} from "@/lib/services/table";
import { InvoiceActions } from "./invoice-actions";

const PAGE_SIZE = 20;

const COLUMNS: ReadonlyArray<{ key: SortKey; label: string; numeric?: boolean }> = [
  { key: "supplier", label: "Supplier / invoice" },
  { key: "invoiceDate", label: "Invoice date" },
  { key: "deadline", label: "Legal deadline" },
  { key: "daysRemaining", label: "Days left", numeric: true },
  { key: "outstanding", label: "Outstanding", numeric: true },
  { key: "taxAtStake", label: "Tax at stake", numeric: true },
  { key: "interest", label: "Interest", numeric: true },
];

const STATUS_OPTIONS: ReadonlyArray<[StatusFilter, string]> = [
  ["ALL", "All invoices"],
  ["AT_RISK", "Tax at stake"],
  ...(Object.keys(STATUS_META) as Status[]).map((s): [StatusFilter, string] => [
    s,
    STATUS_META[s].label,
  ]),
];

function daysLeftText(a: Assessment): string {
  if (a.outstanding <= 0) return "—";
  if (a.daysRemaining < 0) return `${-a.daysRemaining} late`;
  return String(a.daysRemaining);
}

export function InvoiceTable({ assessments }: { assessments: readonly Assessment[] }) {
  const searchId = useId();
  const statusId = useId();
  const [query, setQuery] = useState<TableQuery>(DEFAULT_QUERY);
  const [page, setPage] = useState(1);
  const [undo, setUndo] = useState<{ invoice: Invoice; message: string } | null>(null);
  const { data, dispatch } = useStore();
  // Typing stays responsive while a large table re-filters.
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(
    () => queryAssessments(assessments, deferredQuery),
    [assessments, deferredQuery],
  );
  const { rows, page: current, pageCount } = paginate(filtered, page, PAGE_SIZE);

  const update = (patch: Partial<TableQuery>) => {
    setQuery((q) => ({ ...q, ...patch }));
    setPage(1);
  };

  const toggleSort = (key: SortKey) =>
    update({
      sortKey: key,
      sortDir: query.sortKey === key && query.sortDir === "desc" ? "asc" : "desc",
    });

  const markPaid = ({ invoice }: Assessment) => {
    const paid = { ...invoice, paidAmount: invoice.amount, paidDate: data.settings.asOf };
    dispatch({ type: "upsertInvoice", invoice: paid });
    setUndo({ invoice, message: `${invoice.invoiceNo} marked as paid.` });
  };

  const remove = ({ invoice }: Assessment) => {
    dispatch({ type: "deleteInvoice", id: invoice.id });
    setUndo({ invoice, message: `${invoice.invoiceNo} deleted.` });
  };

  const restore = () => {
    if (!undo) return;
    dispatch({ type: "upsertInvoice", invoice: undo.invoice });
    setUndo(null);
  };

  return (
    <section aria-labelledby="invoices-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="invoices-heading" className="text-xl font-semibold">
          Invoices
        </h2>
        <div className="flex flex-wrap gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor={searchId} className="text-sm font-medium">
              Search
            </label>
            <input
              id={searchId}
              type="search"
              placeholder="Supplier or invoice no."
              value={query.search}
              onChange={(e) => update({ search: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={statusId} className="text-sm font-medium">
              Show
            </label>
            <select
              id={statusId}
              value={query.status}
              onChange={(e) => update({ status: e.target.value as StatusFilter })}
              className={INPUT_CLASS}
            >
              {STATUS_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p role="status" aria-live="polite" className="text-sm font-medium">
            {undo?.message}
          </p>
          {undo && (
            <button type="button" className={SECONDARY_BUTTON} onClick={restore}>
              <Undo2 aria-hidden="true" className="h-4 w-4" />
              Undo
            </button>
          )}
        </div>
        <button
          type="button"
          className={SECONDARY_BUTTON}
          disabled={upcomingDeadlines(assessments).length === 0}
          onClick={() =>
            downloadText(
              "msme-deadlines.ics",
              deadlinesToIcs(assessments, data.settings.asOf),
              "text/calendar",
            )
          }
        >
          <CalendarDays aria-hidden="true" className="h-4 w-4" />
          Export deadlines for Google Calendar
        </button>
      </div>

      <p role="status" aria-live="polite" className="text-sm text-zinc-700 dark:text-zinc-300">
        Showing {rows.length} of {filtered.length} invoice{filtered.length === 1 ? "" : "s"}
        {pageCount > 1 ? ` — page ${current} of ${pageCount}` : ""}.
      </p>

      <TableScroll label="Invoice table">
        <table className="w-full min-w-[1080px] text-left text-sm">
          <caption className="sr-only">
            Invoices with their Section 43B(h) status. Column headers are buttons that sort the
            table.
          </caption>
          <thead className="bg-zinc-50 dark:bg-zinc-900">
            <tr>
              {COLUMNS.map((col) => {
                const active = query.sortKey === col.key;
                const Icon = !active ? ArrowUpDown : query.sortDir === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={
                      active ? (query.sortDir === "asc" ? "ascending" : "descending") : undefined
                    }
                    className={`px-3 py-2 ${col.numeric ? "text-right" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1 rounded font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${col.numeric ? "flex-row-reverse" : ""}`}
                    >
                      {col.label}
                      <Icon
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 ${active ? "" : "opacity-40"}`}
                      />
                    </button>
                  </th>
                );
              })}
              <th scope="col" className="px-3 py-2">
                Status
              </th>
              <th scope="col" className="px-3 py-2">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length + 2} className="px-3 py-8 text-center">
                  No invoices match these filters.
                </td>
              </tr>
            )}
            {rows.map((a) => (
              <tr
                key={a.invoice.id}
                className="border-t border-zinc-200 align-top dark:border-zinc-800"
              >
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
                    <summary className="cursor-pointer text-emerald-800 dark:text-emerald-400">
                      Why?
                    </summary>
                    <p className="mt-1 text-zinc-700 dark:text-zinc-300">{explainStatus(a)}</p>
                    {!a.covered && (
                      <p className="mt-1 text-zinc-700 dark:text-zinc-300">
                        {COVERAGE_EXPLANATION[a.reason]}
                      </p>
                    )}
                  </details>
                </td>
                <td className="px-3 py-2">
                  <InvoiceActions assessment={a} onMarkPaid={markPaid} onDelete={remove} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>

      {pageCount > 1 && (
        <nav aria-label="Invoice table pages" className="flex items-center gap-3">
          <button
            type="button"
            className={SECONDARY_BUTTON}
            disabled={current <= 1}
            onClick={() => setPage(current - 1)}
          >
            Previous
          </button>
          <span className="text-sm tabular-nums">
            Page {current} of {pageCount}
          </span>
          <button
            type="button"
            className={SECONDARY_BUTTON}
            disabled={current >= pageCount}
            onClick={() => setPage(current + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
