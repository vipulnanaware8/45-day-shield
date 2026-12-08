import type { Assessment, Status } from "@/lib/domain/types";

export type StatusFilter = "ALL" | "AT_RISK" | Status;

export type SortKey =
  | "supplier"
  | "invoiceDate"
  | "deadline"
  | "daysRemaining"
  | "outstanding"
  | "taxAtStake"
  | "interest";

export type SortDir = "asc" | "desc";

export interface TableQuery {
  search: string;
  status: StatusFilter;
  sortKey: SortKey;
  sortDir: SortDir;
}

export const DEFAULT_QUERY: TableQuery = {
  search: "",
  status: "ALL",
  sortKey: "taxAtStake",
  sortDir: "desc",
};

/** Tax at stake = tax already lost + tax still recoverable. */
export function taxAtStake(a: Assessment): number {
  return a.taxAtRisk + a.taxLost;
}

const SORTERS: Record<SortKey, (a: Assessment, b: Assessment) => number> = {
  supplier: (a, b) => a.invoice.supplierName.localeCompare(b.invoice.supplierName),
  invoiceDate: (a, b) => a.invoice.invoiceDate.localeCompare(b.invoice.invoiceDate),
  deadline: (a, b) => a.deadline.localeCompare(b.deadline),
  daysRemaining: (a, b) => a.daysRemaining - b.daysRemaining,
  outstanding: (a, b) => a.outstanding - b.outstanding,
  taxAtStake: (a, b) => taxAtStake(a) - taxAtStake(b),
  interest: (a, b) => a.interestAccrued - b.interestAccrued,
};

function matchesStatus(a: Assessment, filter: StatusFilter): boolean {
  if (filter === "ALL") return true;
  if (filter === "AT_RISK") return taxAtStake(a) > 0;
  return a.status === filter;
}

/** Filters by status and free-text search, then sorts stably (ties by invoice number). */
export function queryAssessments(
  assessments: readonly Assessment[],
  query: TableQuery,
): Assessment[] {
  const needle = query.search.trim().toLowerCase();
  const direction = query.sortDir === "asc" ? 1 : -1;
  const sorter = SORTERS[query.sortKey];
  return assessments
    .filter((a) => matchesStatus(a, query.status))
    .filter(
      (a) =>
        needle === "" ||
        a.invoice.invoiceNo.toLowerCase().includes(needle) ||
        a.invoice.supplierName.toLowerCase().includes(needle),
    )
    .sort(
      (a, b) => direction * sorter(a, b) || a.invoice.invoiceNo.localeCompare(b.invoice.invoiceNo),
    );
}

export function paginate<T>(items: readonly T[], page: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * pageSize;
  return { rows: items.slice(start, start + pageSize), page: current, pageCount };
}
