import { roundMoney } from "./money";
import type { Assessment, Kpis } from "./types";

/** Aggregates assessments into dashboard KPIs in a single pass. */
export function computeKpis(assessments: readonly Assessment[]): Kpis {
  const k: Kpis = {
    invoiceCount: assessments.length,
    coveredCount: 0,
    msePayables: 0,
    overdueAmount: 0,
    overdueCount: 0,
    dueSoonAmount: 0,
    dueSoonCount: 0,
    taxAtRisk: 0,
    taxLost: 0,
    interestAccrued: 0,
    complianceScore: null,
  };
  let onTime = 0;
  let judged = 0;

  for (const a of assessments) {
    if (!a.covered) continue;
    k.coveredCount += 1;
    k.msePayables += a.outstanding;
    k.taxAtRisk += a.taxAtRisk;
    k.taxLost += a.taxLost;
    k.interestAccrued += a.interestAccrued;
    if (a.status === "OVERDUE") {
      k.overdueAmount += a.outstanding;
      k.overdueCount += 1;
    } else if (a.status === "DUE_SOON") {
      k.dueSoonAmount += a.outstanding;
      k.dueSoonCount += 1;
    }
    if (a.status === "PAID_ON_TIME") onTime += 1;
    if (a.status === "PAID_ON_TIME" || a.status === "PAID_LATE" || a.status === "OVERDUE") {
      judged += 1;
    }
  }

  k.msePayables = roundMoney(k.msePayables);
  k.overdueAmount = roundMoney(k.overdueAmount);
  k.dueSoonAmount = roundMoney(k.dueSoonAmount);
  k.taxAtRisk = roundMoney(k.taxAtRisk);
  k.taxLost = roundMoney(k.taxLost);
  k.interestAccrued = roundMoney(k.interestAccrued);
  k.complianceScore = judged === 0 ? null : onTime / judged;
  return k;
}

export interface SupplierExposure {
  supplierName: string;
  outstanding: number;
  taxAtRisk: number;
  taxLost: number;
  interestAccrued: number;
  invoiceCount: number;
}

/** Per-supplier exposure for covered invoices, sorted by tax at stake (descending). */
export function exposureBySupplier(assessments: readonly Assessment[]): SupplierExposure[] {
  const map = new Map<string, SupplierExposure>();
  for (const a of assessments) {
    if (!a.covered) continue;
    const name = a.invoice.supplierName;
    const row = map.get(name) ?? {
      supplierName: name,
      outstanding: 0,
      taxAtRisk: 0,
      taxLost: 0,
      interestAccrued: 0,
      invoiceCount: 0,
    };
    row.outstanding = roundMoney(row.outstanding + a.outstanding);
    row.taxAtRisk = roundMoney(row.taxAtRisk + a.taxAtRisk);
    row.taxLost = roundMoney(row.taxLost + a.taxLost);
    row.interestAccrued = roundMoney(row.interestAccrued + a.interestAccrued);
    row.invoiceCount += 1;
    map.set(name, row);
  }
  return [...map.values()].sort(
    (x, y) => y.taxAtRisk + y.taxLost - (x.taxAtRisk + x.taxLost) || y.outstanding - x.outstanding,
  );
}
