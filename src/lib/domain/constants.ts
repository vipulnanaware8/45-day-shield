/**
 * Legal and business constants. Every "magic number" in the compliance engine lives here,
 * with the statutory source it comes from.
 */

/** MSMED Act 2006, Sec 15 — maximum credit period even with a written agreement. */
export const MAX_CREDIT_DAYS = 45;

/** MSMED Act 2006, Sec 15 — payment period when there is no written agreement. */
export const NO_AGREEMENT_CREDIT_DAYS = 15;

/** MSMED Act 2006, Sec 16 — interest is three times the RBI bank rate, compounded monthly. */
export const INTEREST_RATE_MULTIPLIER = 3;

/** Months per year, used for monthly compounding under Sec 16. */
export const MONTHS_PER_YEAR = 12;

/** Days per year used to pro-rate partial months of interest. */
export const DAYS_PER_YEAR = 365;

/** Milliseconds in one day. */
export const MS_PER_DAY = 86_400_000;

/** Indian financial year ends on 31 March (month index 3 when 1-based). */
export const FY_END_MONTH = 3;
export const FY_END_DAY = 31;

/** Default effective tax rate: domestic company under Sec 115BAA (22% + 10% surcharge + 4% cess). */
export const DEFAULT_TAX_RATE = 0.25168;

/** Default RBI bank rate (configurable — verify the current rate before production use). */
export const DEFAULT_BANK_RATE = 0.055;

/** An open invoice is "due soon" when its deadline is this many days away or fewer. */
export const DEFAULT_DUE_SOON_DAYS = 7;

/** Default planning horizon for the Pay-First optimiser, in days. */
export const DEFAULT_PLAN_HORIZON_DAYS = 30;

/** Udyam Registration Number format, e.g. UDYAM-MH-26-0012345. */
export const UDYAM_REGEX = /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/;

/** Input limits (denial-of-service guard for uploads). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_INVOICE_ROWS = 10_000;
export const MAX_INVOICE_AMOUNT = 1_000_000_000_000; // ₹1 lakh crore — sanity cap
export const MAX_TEXT_LENGTH = 200;

/** Statutory references shown to users in explanations and letters. */
export const LAW = {
  sec43Bh: "Section 43B(h), Income-tax Act 1961",
  sec15: "Section 15, MSMED Act 2006",
  sec16: "Section 16, MSMED Act 2006",
  sec18: "Section 18, MSMED Act 2006",
  sec23: "Section 23, MSMED Act 2006",
  samadhaan: "https://samadhaan.msme.gov.in",
} as const;
