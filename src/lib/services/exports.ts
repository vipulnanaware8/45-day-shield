import type { FyReport } from "@/lib/domain/report";
import type { PaymentPlan } from "@/lib/domain/optimizer";
import { toCsv } from "./csv";

/** CSV of a Pay-First Plan, in payment order. */
export function planToCsv(plan: PaymentPlan): string {
  return toCsv(
    [
      "priority",
      "invoiceNo",
      "supplierName",
      "udyamNo",
      "deadline",
      "outstanding",
      "payNow",
      "taxProtected",
      "interestAvoided",
    ],
    plan.lines.map((l, i) => [
      i + 1,
      l.assessment.invoice.invoiceNo,
      l.assessment.invoice.supplierName,
      l.assessment.invoice.udyamNo ?? "",
      l.assessment.deadline,
      l.assessment.outstanding,
      l.pay,
      l.taxProtected,
      l.interestAvoided,
    ]),
  );
}

/** CSV of a 43B(h) financial-year report, including a totals row. */
export function reportToCsv(report: FyReport): string {
  const t = report.totals;
  return toCsv(
    [
      "supplierName",
      "udyamNo",
      "msmeCategory",
      "invoiceCount",
      "invoiceValue",
      "paidOnTime",
      "outstanding",
      "disallowed43Bh",
      "atRisk",
      "sec16Interest",
    ],
    [
      ...report.rows.map((r) => [
        r.supplierName,
        r.udyamNo,
        r.msmeCategory,
        r.invoiceCount,
        r.invoiceValue,
        r.paidOnTime,
        r.outstanding,
        r.disallowed,
        r.atRisk,
        r.interest,
      ]),
      [
        `TOTAL ${report.label}`,
        "",
        "",
        t.invoiceCount,
        t.invoiceValue,
        t.paidOnTime,
        t.outstanding,
        t.disallowed,
        t.atRisk,
        t.interest,
      ],
    ],
  );
}
