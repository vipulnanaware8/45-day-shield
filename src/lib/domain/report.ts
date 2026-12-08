import { fyLabel } from "./dates";
import { roundMoney } from "./money";
import type { Assessment, IsoDate } from "./types";

export interface ReportRow {
  supplierName: string;
  udyamNo: string;
  msmeCategory: string;
  invoiceCount: number;
  invoiceValue: number;
  paidOnTime: number;
  outstanding: number;
  disallowed: number;
  atRisk: number;
  interest: number;
}

export interface FyReport {
  fyEnd: IsoDate;
  label: string;
  rows: ReportRow[];
  totals: Omit<ReportRow, "supplierName" | "udyamNo" | "msmeCategory">;
}

/** Financial years (by expense date) that contain covered invoices, newest first. */
export function reportYears(assessments: readonly Assessment[]): IsoDate[] {
  const years = new Set<IsoDate>();
  for (const a of assessments) if (a.covered) years.add(a.expenseFyEnd);
  return [...years].sort().reverse();
}

/**
 * Section 43B(h) report for one financial year, grouped by supplier — the information a
 * tax auditor needs for Form 3CD clause 22 and the 43B(h) disallowance computation.
 */
export function buildFyReport(assessments: readonly Assessment[], fyEnd: IsoDate): FyReport {
  const map = new Map<string, ReportRow>();
  for (const a of assessments) {
    if (!a.covered || a.expenseFyEnd !== fyEnd) continue;
    const key = a.invoice.supplierName;
    const row = map.get(key) ?? {
      supplierName: key,
      udyamNo: a.invoice.udyamNo ?? "",
      msmeCategory: a.invoice.msmeCategory,
      invoiceCount: 0,
      invoiceValue: 0,
      paidOnTime: 0,
      outstanding: 0,
      disallowed: 0,
      atRisk: 0,
      interest: 0,
    };
    row.invoiceCount += 1;
    row.invoiceValue = roundMoney(row.invoiceValue + a.invoice.amount);
    if (a.status === "PAID_ON_TIME") row.paidOnTime = roundMoney(row.paidOnTime + a.paidAsOf);
    row.outstanding = roundMoney(row.outstanding + a.outstanding);
    row.disallowed = roundMoney(row.disallowed + a.disallowedAmount);
    row.atRisk = roundMoney(row.atRisk + a.recoverableAmount);
    row.interest = roundMoney(row.interest + a.interestAccrued);
    map.set(key, row);
  }
  const rows = [...map.values()].sort(
    (x, y) =>
      y.disallowed + y.atRisk - (x.disallowed + x.atRisk) || y.invoiceValue - x.invoiceValue,
  );
  const sum = (k: keyof FyReport["totals"]) => roundMoney(rows.reduce((s, r) => s + r[k], 0));
  return {
    fyEnd,
    label: fyLabel(fyEnd),
    rows,
    totals: {
      invoiceCount: rows.reduce((s, r) => s + r.invoiceCount, 0),
      invoiceValue: sum("invoiceValue"),
      paidOnTime: sum("paidOnTime"),
      outstanding: sum("outstanding"),
      disallowed: sum("disallowed"),
      atRisk: sum("atRisk"),
      interest: sum("interest"),
    },
  };
}
