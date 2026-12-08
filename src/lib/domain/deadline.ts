import { MAX_CREDIT_DAYS, NO_AGREEMENT_CREDIT_DAYS } from "./constants";
import { addDays } from "./dates";
import type { Invoice, IsoDate } from "./types";

/**
 * Credit period allowed under MSMED Act Sec 15.
 * - Written agreement: the agreed period, capped at 45 days. If the agreement does not
 *   state a period, the 45-day maximum is assumed.
 * - No written agreement: 15 days.
 */
export function creditDaysFor(
  invoice: Pick<Invoice, "hasWrittenAgreement" | "agreedCreditDays">,
): number {
  if (!invoice.hasWrittenAgreement) return NO_AGREEMENT_CREDIT_DAYS;
  const agreed = invoice.agreedCreditDays ?? MAX_CREDIT_DAYS;
  return Math.min(Math.max(agreed, 0), MAX_CREDIT_DAYS);
}

/** Day of acceptance: the explicit acceptance date if given, otherwise the invoice date. */
export function acceptanceDateFor(
  invoice: Pick<Invoice, "acceptanceDate" | "invoiceDate">,
): IsoDate {
  return invoice.acceptanceDate ?? invoice.invoiceDate;
}

/** Last day on which payment satisfies Sec 15. */
export function deadlineFor(invoice: Invoice): IsoDate {
  return addDays(acceptanceDateFor(invoice), creditDaysFor(invoice));
}
