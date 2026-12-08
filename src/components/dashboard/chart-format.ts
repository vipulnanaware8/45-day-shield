import { formatDate } from "@/lib/domain/dates";
import type { WeekBucket } from "@/lib/domain/kpis";
import { formatInr, formatInrCompact } from "@/lib/domain/money";

/** Shared chart styling and label formatters (pure, unit-tested). */
export const TOOLTIP_STYLE = {
  background: "var(--surface-1)",
  border: "1px solid var(--grid)",
  borderRadius: 8,
  color: "var(--text-primary)",
  fontSize: 13,
};

export const MAX_SUPPLIERS = 8;
export const LABEL_WIDTH = 170;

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
