"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDate } from "@/lib/domain/dates";
import type { SupplierExposure, WeekBucket } from "@/lib/domain/kpis";
import { formatInr, formatInrCompact } from "@/lib/domain/money";

const TOOLTIP_STYLE = {
  background: "var(--surface-1)",
  border: "1px solid var(--grid)",
  borderRadius: 8,
  color: "var(--text-primary)",
  fontSize: 13,
};

const MAX_SUPPLIERS = 8;
const LABEL_WIDTH = 170;

/** Truncates long supplier names for axis labels. */
export function shorten(name: string, max = 24): string {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

/** Tooltip/table label for a deadline bucket: a date range, or "Already overdue". */
export function weekRangeLabel(b: WeekBucket | undefined): string {
  if (!b) return "";
  return b.start ? `${formatDate(b.start)} – ${formatDate(b.end)}` : "Already overdue";
}

/** Formats a chart value as rupees with the series name, for tooltips. */
export const moneyTooltip =
  (series: string) =>
  (v: unknown): [string, string] => [formatInr(Number(v)), series];

/** Compact rupee label for bar ends and axes. */
export const compactLabel = (v: unknown): string => formatInrCompact(Number(v));

/** Horizontal bars: tax at stake per supplier (single series — the title names it). */
export function TaxBySupplierChart({ rows }: { rows: readonly SupplierExposure[] }) {
  const data = rows
    .map((r) => ({ name: r.supplierName, value: r.taxAtRisk + r.taxLost }))
    .filter((r) => r.value > 0)
    .slice(0, MAX_SUPPLIERS);

  return (
    <figure className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
      <figcaption>
        <h3 className="font-semibold">Tax at stake by supplier</h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          At risk + already lost, top {MAX_SUPPLIERS} suppliers
        </p>
      </figcaption>
      {data.length === 0 ? (
        <p className="py-10 text-center text-sm text-zinc-600 dark:text-zinc-400">
          No tax at stake — every covered invoice is on track.
        </p>
      ) : (
        <div className="viz-root viz-series-1 h-72" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              accessibilityLayer={false}
              data={data}
              layout="vertical"
              margin={{ left: 8, right: 56 }}
              barCategoryGap={6}
            >
              <CartesianGrid horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={formatInrCompact}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={LABEL_WIDTH}
                tickFormatter={(v: string) => shorten(v)}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--grid)", opacity: 0.4 }}
                contentStyle={TOOLTIP_STYLE}
                formatter={moneyTooltip("Tax at stake")}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey="value" position="right" formatter={compactLabel} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {data.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-emerald-800 dark:text-emerald-400">
            Show as table
          </summary>
          <table className="mt-2 w-full text-left">
            <caption className="sr-only">Tax at stake by supplier</caption>
            <thead>
              <tr>
                <th scope="col" className="py-1">
                  Supplier
                </th>
                <th scope="col" className="py-1 text-right">
                  Tax at stake
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.name} className="border-t border-zinc-200 dark:border-zinc-800">
                  <td className="py-1">{d.name}</td>
                  <td className="py-1 text-right tabular-nums">{formatInr(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </figure>
  );
}

/** Columns: covered unpaid amounts by when they fall due. */
export function DueByWeekChart({ buckets }: { buckets: readonly WeekBucket[] }) {
  const data = buckets.map((b) => ({ ...b }));
  const empty = data.every((b) => b.amount === 0);

  return (
    <figure className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
      <figcaption>
        <h3 className="font-semibold">MSE payments falling due</h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Unpaid amounts to micro & small suppliers, by week of legal deadline
        </p>
      </figcaption>
      {empty ? (
        <p className="py-10 text-center text-sm text-zinc-600 dark:text-zinc-400">
          Nothing due in the next 8 weeks.
        </p>
      ) : (
        <div className="viz-root viz-series-1 h-72" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              accessibilityLayer={false}
              data={data}
              margin={{ top: 20, left: 8, right: 8 }}
              barCategoryGap={4}
            >
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} fontSize={12} />
              <YAxis
                tickFormatter={formatInrCompact}
                tickLine={false}
                axisLine={false}
                width={64}
              />
              <Tooltip
                cursor={{ fill: "var(--grid)", opacity: 0.4 }}
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={(_, payload) =>
                  weekRangeLabel(payload?.[0]?.payload as WeekBucket | undefined)
                }
                formatter={moneyTooltip("Amount due")}
              />
              <Bar dataKey="amount" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {!empty && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-emerald-800 dark:text-emerald-400">
            Show as table
          </summary>
          <table className="mt-2 w-full text-left">
            <caption className="sr-only">MSE payments falling due by week</caption>
            <thead>
              <tr>
                <th scope="col" className="py-1">
                  Period
                </th>
                <th scope="col" className="py-1 text-right">
                  Invoices
                </th>
                <th scope="col" className="py-1 text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((b) => (
                <tr key={b.label} className="border-t border-zinc-200 dark:border-zinc-800">
                  <td className="py-1">
                    {b.start ? `${formatDate(b.start)} – ${formatDate(b.end)}` : "Overdue"}
                  </td>
                  <td className="py-1 text-right tabular-nums">{b.count}</td>
                  <td className="py-1 text-right tabular-nums">{formatInr(b.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </figure>
  );
}
