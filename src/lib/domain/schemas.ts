import { z } from "zod";
import { MAX_DATE, MAX_INVOICE_AMOUNT, MAX_TEXT_LENGTH, MIN_DATE } from "./constants";
import { normalizeUdyam } from "./coverage";
import { isValidIsoDate, normalizeDate } from "./dates";
import { stripCurrencyFormatting } from "./money";
import type { CashFlowItem } from "./forecast";
import type { Invoice, Settings } from "./types";

const MAX_CREDIT_INPUT_DAYS = 365;
const MAX_DUE_SOON_DAYS = 60;
const MAX_BANK_RATE = 0.5;

/** Treats empty / whitespace-only strings as "not provided". */
function blankToUndefined(value: unknown): unknown {
  return typeof value === "string" && value.trim() === "" ? undefined : value;
}

const text = z
  .string({ error: "Required" })
  .trim()
  .min(1, "Required")
  .max(MAX_TEXT_LENGTH, `Must be at most ${MAX_TEXT_LENGTH} characters`);

const isoDate = z
  .string({ error: "Required" })
  .trim()
  .refine(isValidIsoDate, "Use a valid date in yyyy-mm-dd format")
  // ISO dates compare correctly as strings; the range rejects typos such as year 0202.
  .refine(
    (d) => d >= MIN_DATE && d <= MAX_DATE,
    `Date must be between ${MIN_DATE} and ${MAX_DATE}`,
  );

/** Accepts yyyy-mm-dd, dd-mm-yyyy, dd/mm/yyyy and dd.mm.yyyy; outputs yyyy-mm-dd. */
const flexibleDate = z.string({ error: "Required" }).transform((value, ctx) => {
  const iso = normalizeDate(value);
  if (iso === null) {
    ctx.addIssue({ code: "custom", message: "Use a valid date (yyyy-mm-dd or dd/mm/yyyy)" });
    return z.NEVER;
  }
  return iso;
});

/** Parses "₹1,23,456.50", "1 23 456" or 123456 into a number. */
const rupees = z.preprocess(
  (value) => (typeof value === "string" ? stripCurrencyFormatting(value) : value),
  z.coerce
    .number({ error: "Must be a number" })
    .min(0, "Cannot be negative")
    .max(MAX_INVOICE_AMOUNT, "Amount is unrealistically large"),
);

const TRUE_WORDS = new Set(["yes", "y", "true", "1"]);
const FALSE_WORDS = new Set(["no", "n", "false", "0"]);

const yesNo = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    const word = value.trim().toLowerCase();
    if (TRUE_WORDS.has(word)) return true;
    if (FALSE_WORDS.has(word)) return false;
    return value;
  },
  z.boolean({ error: "Use yes or no" }),
);

const upperEnum = <T extends readonly [string, ...string[]]>(values: T, message: string) =>
  z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toUpperCase() : value),
    z.enum(values, { error: message }),
  );

export const MSME_CATEGORIES = ["MICRO", "SMALL", "MEDIUM", "NONE"] as const;
export const ENTERPRISE_TYPES = ["MANUFACTURER", "SERVICE", "TRADER"] as const;

const msmeCategory = upperEnum(MSME_CATEGORIES, "Use MICRO, SMALL, MEDIUM or NONE");
const enterpriseType = upperEnum(ENTERPRISE_TYPES, "Use MANUFACTURER, SERVICE or TRADER");

const creditDays = z.coerce
  .number({ error: "Must be a number" })
  .int("Must be a whole number of days")
  .min(0, "Cannot be negative")
  .max(MAX_CREDIT_INPUT_DAYS, `Must be at most ${MAX_CREDIT_INPUT_DAYS}`);

function checkPayment(
  inv: { amount: number; paidAmount: number; paidDate?: string },
  ctx: z.RefinementCtx,
): void {
  if (inv.amount <= 0) {
    ctx.addIssue({ code: "custom", path: ["amount"], message: "Must be greater than zero" });
  }
  if (inv.paidAmount > inv.amount) {
    ctx.addIssue({
      code: "custom",
      path: ["paidAmount"],
      message: "Cannot exceed the invoice amount",
    });
  }
  if (inv.paidAmount > 0 && !inv.paidDate) {
    ctx.addIssue({
      code: "custom",
      path: ["paidDate"],
      message: "Required when an amount is paid",
    });
  }
}

/** Schema for a stored / form-submitted invoice (already-typed values). */
export const invoiceSchema = z
  .object({
    id: text,
    invoiceNo: text,
    supplierName: text,
    udyamNo: z.preprocess(blankToUndefined, z.string().trim().transform(normalizeUdyam).optional()),
    udyamRegisteredOn: z.preprocess(blankToUndefined, isoDate.optional()),
    msmeCategory,
    enterpriseType,
    invoiceDate: isoDate,
    acceptanceDate: z.preprocess(blankToUndefined, isoDate.optional()),
    hasWrittenAgreement: z.boolean(),
    agreedCreditDays: z.preprocess(blankToUndefined, creditDays.optional()),
    amount: rupees,
    paidAmount: rupees,
    paidDate: z.preprocess(blankToUndefined, isoDate.optional()),
  })
  .superRefine(checkPayment) satisfies z.ZodType<Invoice>;

/**
 * Schema for one CSV row (all values are strings). Optional columns get safe defaults:
 * category NONE (not covered), type MANUFACTURER, paid 0. A written agreement is assumed
 * when credit days are given but the agreement column is blank.
 */
export const csvRowSchema = z
  .object({
    invoiceNo: text,
    supplierName: text,
    udyamNo: z.preprocess(blankToUndefined, z.string().trim().transform(normalizeUdyam).optional()),
    udyamRegisteredOn: z.preprocess(blankToUndefined, flexibleDate.optional()),
    msmeCategory: z.preprocess(blankToUndefined, msmeCategory.default("NONE")),
    enterpriseType: z.preprocess(blankToUndefined, enterpriseType.default("MANUFACTURER")),
    invoiceDate: flexibleDate,
    acceptanceDate: z.preprocess(blankToUndefined, flexibleDate.optional()),
    hasWrittenAgreement: z.preprocess(blankToUndefined, yesNo.optional()),
    agreedCreditDays: z.preprocess(blankToUndefined, creditDays.optional()),
    amount: z.preprocess(blankToUndefined, rupees),
    paidAmount: z.preprocess(blankToUndefined, rupees.default(0)),
    paidDate: z.preprocess(blankToUndefined, flexibleDate.optional()),
  })
  .superRefine(checkPayment)
  .transform((row): Omit<Invoice, "id"> => ({
    ...row,
    hasWrittenAgreement: row.hasWrittenAgreement ?? row.agreedCreditDays !== undefined,
  }));

export const CSV_COLUMNS = [
  "invoiceNo",
  "supplierName",
  "udyamNo",
  "udyamRegisteredOn",
  "msmeCategory",
  "enterpriseType",
  "invoiceDate",
  "acceptanceDate",
  "hasWrittenAgreement",
  "agreedCreditDays",
  "amount",
  "paidAmount",
  "paidDate",
] as const;

export const REQUIRED_CSV_COLUMNS = ["invoiceNo", "supplierName", "invoiceDate", "amount"] as const;

export const cashFlowItemSchema = z.object({
  date: isoDate,
  amount: z.coerce
    .number({ error: "Must be a number" })
    .gt(0, "Must be greater than zero")
    .max(MAX_INVOICE_AMOUNT),
  label: text,
}) satisfies z.ZodType<CashFlowItem>;

export const settingsSchema = z.object({
  taxRate: z.coerce.number().min(0, "Cannot be negative").max(1, "Must be at most 100%"),
  bankRate: z.coerce
    .number()
    .min(0, "Cannot be negative")
    .max(MAX_BANK_RATE, `Must be at most ${MAX_BANK_RATE * 100}%`),
  dueSoonDays: z.coerce.number().int().min(0).max(MAX_DUE_SOON_DAYS),
  asOf: isoDate,
}) satisfies z.ZodType<Settings>;
