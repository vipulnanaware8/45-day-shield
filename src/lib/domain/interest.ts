import { DAYS_PER_YEAR, INTEREST_RATE_MULTIPLIER, MONTHS_PER_YEAR } from "./constants";
import { diffDays } from "./dates";
import { roundMoney } from "./money";
import type { IsoDate } from "./types";

/**
 * Interest payable under MSMED Act Sec 16: compound interest with monthly rests at
 * three times the RBI bank rate, running from the day after the deadline until payment.
 * Partial months are pro-rated on a 365-day year.
 *
 * This interest is never deductible for income tax (MSMED Act Sec 23).
 */
export function section16Interest(
  principal: number,
  deadline: IsoDate,
  paidOrAsOf: IsoDate,
  bankRate: number,
): number {
  const daysLate = diffDays(deadline, paidOrAsOf);
  if (principal <= 0 || daysLate <= 0 || bankRate <= 0) return 0;
  const monthlyRate = (INTEREST_RATE_MULTIPLIER * bankRate) / MONTHS_PER_YEAR;
  const months = (daysLate * MONTHS_PER_YEAR) / DAYS_PER_YEAR;
  return roundMoney(principal * (Math.pow(1 + monthlyRate, months) - 1));
}
