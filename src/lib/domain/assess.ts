import { checkCoverage } from "./coverage";
import { diffDays, formatDate, fyEndFor } from "./dates";
import { acceptanceDateFor, creditDaysFor, deadlineFor } from "./deadline";
import { section16Interest } from "./interest";
import { roundMoney } from "./money";
import { provisionFor } from "./provision";
import type { Assessment, Invoice, Settings, Status } from "./types";

/**
 * Amount paid on or before `asOf`. A payment without a date, or dated after `asOf`,
 * is treated as not yet made (conservative, and enables "as of" time travel).
 */
export function paidAsOf(invoice: Invoice, asOf: string): number {
  if (!invoice.paidDate || invoice.paidDate > asOf) return 0;
  return roundMoney(Math.min(Math.max(invoice.paidAmount, 0), invoice.amount));
}

function statusFor(args: {
  covered: boolean;
  outstanding: number;
  paidDate: string | undefined;
  deadline: string;
  asOf: string;
  daysRemaining: number;
  dueSoonDays: number;
}): Status {
  if (!args.covered) return "NOT_APPLICABLE";
  if (args.outstanding <= 0) {
    return args.paidDate !== undefined && args.paidDate <= args.deadline
      ? "PAID_ON_TIME"
      : "PAID_LATE";
  }
  if (args.asOf > args.deadline) return "OVERDUE";
  return args.daysRemaining <= args.dueSoonDays ? "DUE_SOON" : "OPEN";
}

/**
 * Full Section 43B(h) assessment of one invoice as of `settings.asOf`.
 *
 * Disallowance rules (actual-payment basis, see SRS assumption A5):
 * - A portion paid **late and after the expense FY ends** is disallowed for that FY.
 * - A portion paid late but **within the same FY** is still deductible (interest still applies).
 * - An unpaid portion that is overdue after the FY has ended is **locked** as disallowed.
 * - An unpaid overdue portion while the FY is still open is **recoverable** (pay before 31 March).
 */
export function assessInvoice(invoice: Invoice, settings: Settings): Assessment {
  const { asOf, bankRate, taxRate, dueSoonDays } = settings;
  const { covered, reason } = checkCoverage(invoice);
  const acceptanceDate = acceptanceDateFor(invoice);
  const creditDays = creditDaysFor(invoice);
  const deadline = deadlineFor(invoice);
  const expenseFyEnd = fyEndFor(invoice.invoiceDate);
  const paid = paidAsOf(invoice, asOf);
  const outstanding = roundMoney(invoice.amount - paid);
  const daysRemaining = diffDays(asOf, deadline);
  const paidDate = paid > 0 ? invoice.paidDate : undefined;

  const status = statusFor({
    covered,
    outstanding,
    paidDate,
    deadline,
    asOf,
    daysRemaining,
    dueSoonDays,
  });

  let interestAccrued = 0;
  let disallowedAmount = 0;
  let recoverableAmount = 0;

  if (covered) {
    const paidLate = paidDate !== undefined && paidDate > deadline;
    if (paidLate) {
      interestAccrued += section16Interest(paid, deadline, paidDate, bankRate);
      if (paidDate > expenseFyEnd) disallowedAmount += paid;
    }
    if (outstanding > 0 && asOf > deadline) {
      interestAccrued += section16Interest(outstanding, deadline, asOf, bankRate);
      if (asOf > expenseFyEnd) disallowedAmount += outstanding;
      else recoverableAmount += outstanding;
    }
  }

  return {
    invoice,
    covered,
    reason,
    acceptanceDate,
    creditDays,
    deadline,
    expenseFyEnd,
    status,
    daysRemaining,
    paidAsOf: paid,
    outstanding,
    interestAccrued: roundMoney(interestAccrued),
    disallowedAmount: roundMoney(disallowedAmount),
    recoverableAmount: roundMoney(recoverableAmount),
    taxLost: roundMoney(disallowedAmount * taxRate),
    taxAtRisk: roundMoney(recoverableAmount * taxRate),
  };
}

export function assessAll(invoices: readonly Invoice[], settings: Settings): Assessment[] {
  return invoices.map((invoice) => assessInvoice(invoice, settings));
}

/** Plain-language explanation of a status, citing the law. */
export function explainStatus(a: Assessment): string {
  switch (a.status) {
    case "NOT_APPLICABLE":
      return `${provisionFor(a.invoice.invoiceDate).section} does not apply to this supplier.`;
    case "PAID_ON_TIME":
      return `Paid within the ${a.creditDays}-day limit (MSMED Sec 15). Fully deductible.`;
    case "PAID_LATE":
      return a.disallowedAmount > 0
        ? `Paid after the ${a.creditDays}-day limit and after the financial year closed. Deduction moves to the year of payment; Sec 16 interest is payable and never deductible.`
        : `Paid after the ${a.creditDays}-day limit but within the same financial year, so still deductible. Sec 16 interest is payable and never deductible.`;
    case "OVERDUE":
      return a.recoverableAmount > 0
        ? `Overdue by ${-a.daysRemaining} days. Pay by ${formatDate(a.expenseFyEnd)} to keep the deduction in this financial year.`
        : `Overdue by ${-a.daysRemaining} days and the financial year has closed. The deduction is lost for that year under ${provisionFor(a.invoice.invoiceDate).section}.`;
    case "DUE_SOON":
      return `Deadline in ${a.daysRemaining} day${a.daysRemaining === 1 ? "" : "s"}. Pay by ${formatDate(a.deadline)} to stay compliant.`;
    case "OPEN":
      return `Within the ${a.creditDays}-day credit period. Pay by ${formatDate(a.deadline)}.`;
  }
}
