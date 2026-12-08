import type { Assessment } from "@/lib/domain/types";

/** Parties with MSMED-covered unpaid invoices and their total outstanding, largest first. */
export function outstandingByParty(assessments: readonly Assessment[]): [string, number][] {
  const totals = new Map<string, number>();
  for (const a of assessments) {
    if (!a.covered || a.outstanding <= 0) continue;
    const name = a.invoice.supplierName;
    totals.set(name, (totals.get(name) ?? 0) + a.outstanding);
  }
  return [...totals.entries()].sort((x, y) => y[1] - x[1]);
}
