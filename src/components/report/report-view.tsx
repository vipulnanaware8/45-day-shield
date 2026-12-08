"use client";

import { Download, Printer } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useStore } from "@/components/store-provider";
import { TableScroll } from "@/components/ui/table-scroll";
import { EmptyState, LoadingState } from "@/components/ui/page-states";
import { INPUT_CLASS, SECONDARY_BUTTON } from "@/components/ui/styles";
import { formatDate, fyLabel } from "@/lib/domain/dates";
import { formatInr } from "@/lib/domain/money";
import { provisionFor } from "@/lib/domain/provision";
import { buildFyReport, reportYears } from "@/lib/domain/report";
import { downloadText } from "@/lib/services/download";
import { reportToCsv } from "@/lib/services/exports";

const COLUMNS = [
  "Invoices",
  "Invoice value",
  "Paid on time",
  "Outstanding",
  "Disallowed",
  "At risk (recoverable)",
  "Sec 16 interest",
] as const;

export function ReportView() {
  const { data, ready, assessments } = useStore();
  const fyId = useId();
  const years = useMemo(() => reportYears(assessments), [assessments]);
  const [chosen, setChosen] = useState("");
  const fyEnd = years.includes(chosen) ? chosen : (years[0] ?? "");
  const report = useMemo(
    () => (fyEnd ? buildFyReport(assessments, fyEnd) : null),
    [assessments, fyEnd],
  );

  if (!ready) return <LoadingState />;
  if (data.invoices.length === 0 || !report) {
    return (
      <EmptyState title="Nothing to report yet">
        <p>
          The report lists invoices from micro and small suppliers covered by Section 43B(h) /
          37(2)(g).
        </p>
      </EmptyState>
    );
  }

  const t = report.totals;

  return (
    <div className="flex flex-col gap-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={fyId} className="text-sm font-medium">
            Financial year of expense
          </label>
          <select
            id={fyId}
            value={fyEnd}
            onChange={(e) => setChosen(e.target.value)}
            className={INPUT_CLASS}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {fyLabel(y)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className={SECONDARY_BUTTON}
            onClick={() =>
              downloadText(
                `43Bh-report-${report.label.replace(/\s+/g, "-")}.csv`,
                reportToCsv(report),
                "text/csv",
              )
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

      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <dt className="text-sm text-zinc-700 dark:text-zinc-300">
            Disallowed for {report.label}
          </dt>
          <dd className="text-2xl font-semibold tabular-nums">{formatInr(t.disallowed)}</dd>
        </div>
        <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <dt className="text-sm text-zinc-700 dark:text-zinc-300">
            Still recoverable before {formatDate(report.fyEnd)}
          </dt>
          <dd className="text-2xl font-semibold tabular-nums">{formatInr(t.atRisk)}</dd>
        </div>
        <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <dt className="text-sm text-zinc-700 dark:text-zinc-300">
            Sec 16 interest (not deductible)
          </dt>
          <dd className="text-2xl font-semibold tabular-nums">{formatInr(t.interest)}</dd>
        </div>
      </dl>

      <TableScroll label="Disallowance statement table">
        <table className="w-full min-w-[960px] text-left text-sm">
          <caption className="px-3 py-2 text-left font-semibold">
            {provisionFor(report.fyEnd).section} statement — {report.label} (expense year), as of{" "}
            {formatDate(data.settings.asOf)}
          </caption>
          <thead className="bg-zinc-50 dark:bg-zinc-900">
            <tr>
              <th scope="col" className="px-3 py-2">
                Supplier (Udyam no., category)
              </th>
              {COLUMNS.map((c) => (
                <th key={c} scope="col" className="px-3 py-2 text-right">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.rows.map((r) => (
              <tr key={r.supplierName} className="border-t border-zinc-200 dark:border-zinc-800">
                <th scope="row" className="px-3 py-2 font-normal">
                  <span className="block font-medium">{r.supplierName}</span>
                  <span className="block text-xs text-zinc-600 dark:text-zinc-400">
                    {r.udyamNo} · {r.msmeCategory === "MICRO" ? "Micro" : "Small"}
                  </span>
                </th>
                <td className="px-3 py-2 text-right tabular-nums">{r.invoiceCount}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatInr(r.invoiceValue)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatInr(r.paidOnTime)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatInr(r.outstanding)}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">
                  {formatInr(r.disallowed)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{formatInr(r.atRisk)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatInr(r.interest)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-zinc-400 font-semibold dark:border-zinc-600">
            <tr>
              <th scope="row" className="px-3 py-2">
                Total
              </th>
              <td className="px-3 py-2 text-right tabular-nums">{t.invoiceCount}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatInr(t.invoiceValue)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatInr(t.paidOnTime)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatInr(t.outstanding)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatInr(t.disallowed)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatInr(t.atRisk)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatInr(t.interest)}</td>
            </tr>
          </tfoot>
        </table>
      </TableScroll>

      <p className="text-xs text-zinc-600 dark:text-zinc-400">
        “Disallowed” = sums payable to micro/small enterprises not paid within the Section 15 MSMED
        time limit and still unpaid (or paid late) after the financial year closed; deductible in
        the year of actual payment. Use for the MSE-dues disclosure in your tax audit report.
        Interest under Section 16 is not deductible (Section 23). Decision support only — verify
        with your tax auditor.
      </p>
    </div>
  );
}
