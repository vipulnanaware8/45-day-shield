import { assessAll } from "@/lib/domain/assess";
import { addDays } from "@/lib/domain/dates";
import type { CashFlowItem } from "@/lib/domain/forecast";
import type { Invoice, IsoDate } from "@/lib/domain/types";
import { type AppData, defaultSettings } from "./store";

import { INFLOW_PLAN, SPECS, SUPPLIERS } from "./sample-data-specs";

const LAKH = 100_000;
const OPENING_BUFFER_DAYS = 14;

export function buildSampleInvoices(asOf: IsoDate): Invoice[] {
  const counters = new Map<string, number>();
  return SPECS.map(([supplierIndex, daysAgo, amount, credit, payment], i) => {
    const s = SUPPLIERS[supplierIndex];
    if (!s) throw new Error(`Sample spec ${i} refers to unknown supplier ${supplierIndex}`);
    const n = (counters.get(s.code) ?? 100) + 1;
    counters.set(s.code, n);
    const invoice: Invoice = {
      id: `sample-${i + 1}`,
      invoiceNo: `${s.code}/${n}`,
      supplierName: s.name,
      udyamNo: s.udyamNo,
      udyamRegisteredOn:
        s.registeredDaysAgo === undefined ? undefined : addDays(asOf, -s.registeredDaysAgo),
      msmeCategory: s.category,
      enterpriseType: s.type,
      invoiceDate: addDays(asOf, -daysAgo),
      hasWrittenAgreement: credit !== null,
      agreedCreditDays: credit ?? undefined,
      amount,
      paidAmount: payment ? Math.round(amount * payment[1]) : 0,
      paidDate: payment ? addDays(asOf, -payment[0]) : undefined,
    };
    return invoice;
  });
}

/**
 * Complete demo dataset. The opening balance covers everything already overdue plus half of
 * the next two weeks' payables, so the forecast shows a realistic short-term cash crunch.
 */
export function buildSampleData(asOf: IsoDate): AppData {
  const settings = defaultSettings(asOf);
  const invoices = buildSampleInvoices(asOf);
  const assessments = assessAll(invoices, settings);
  const bufferEnd = addDays(asOf, OPENING_BUFFER_DAYS);
  let dueNow = 0;
  let dueSoon = 0;
  for (const a of assessments) {
    if (a.outstanding <= 0) continue;
    if (a.deadline <= asOf) dueNow += a.outstanding;
    else if (a.deadline <= bufferEnd) dueSoon += a.outstanding;
  }
  const openingBalance = Math.round((dueNow + dueSoon / 2) / LAKH) * LAKH;
  const inflows: CashFlowItem[] = INFLOW_PLAN.map(([days, amount, label]) => ({
    date: addDays(asOf, days),
    amount,
    label,
  }));
  return { invoices, settings, openingBalance, inflows };
}
