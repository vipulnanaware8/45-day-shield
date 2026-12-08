"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, CalendarDays, Undo2 } from "lucide-react";
import { useDeferredValue, useId, useMemo, useState } from "react";
import { useStore } from "@/components/store-provider";
import { TableScroll } from "@/components/ui/table-scroll";
import { STATUS_META } from "@/components/ui/status-badge";
import { INPUT_CLASS, SECONDARY_BUTTON } from "@/components/ui/styles";

import type { Assessment, Invoice, Status } from "@/lib/domain/types";
import { deadlinesToIcs, hasUpcomingDeadline } from "@/lib/services/calendar";
import { downloadText } from "@/lib/services/download";
import {
  DEFAULT_QUERY,
  type SortKey,
  type StatusFilter,
  type TableQuery,
  paginate,
  queryAssessments,
} from "@/lib/services/table";
import { Pagination } from "@/components/ui/pagination";
import { InvoiceRow } from "./invoice-row";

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
          disabled={!assessments.some(hasUpcomingDeadline)}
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
              <InvoiceRow
                key={a.invoice.id}
                assessment={a}
                onMarkPaid={markPaid}
                onDelete={remove}
              />
            ))}
          </tbody>
        </table>
      </TableScroll>

      <Pagination
        label="Invoice table pages"
        page={current}
        pageCount={pageCount}
        onChange={setPage}
      />
    </section>
  );
}
