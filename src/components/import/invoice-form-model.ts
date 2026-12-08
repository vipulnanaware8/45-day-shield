import { invoiceSchema } from "@/lib/domain/schemas";
import type { Invoice } from "@/lib/domain/types";
import { sanitizeText } from "@/lib/services/sanitize";

/** Raw form state: every field is the text the user typed. */
export type FormValues = Record<
  | "invoiceNo"
  | "supplierName"
  | "udyamNo"
  | "msmeCategory"
  | "enterpriseType"
  | "invoiceDate"
  | "acceptanceDate"
  | "agreedCreditDays"
  | "amount"
  | "paidAmount"
  | "paidDate",
  string
> & { hasWrittenAgreement: boolean };

export type FormErrors = Partial<Record<keyof FormValues, string>>;

export type ValidationResult = { ok: true; invoice: Invoice } | { ok: false; errors: FormErrors };

/** Form state for a new invoice, or for editing `inv`. */
export function toValues(inv?: Invoice): FormValues {
  return {
    invoiceNo: inv?.invoiceNo ?? "",
    supplierName: inv?.supplierName ?? "",
    udyamNo: inv?.udyamNo ?? "",
    msmeCategory: inv?.msmeCategory ?? "MICRO",
    enterpriseType: inv?.enterpriseType ?? "MANUFACTURER",
    invoiceDate: inv?.invoiceDate ?? "",
    acceptanceDate: inv?.acceptanceDate ?? "",
    hasWrittenAgreement: inv?.hasWrittenAgreement ?? true,
    agreedCreditDays: inv?.agreedCreditDays?.toString() ?? "45",
    amount: inv?.amount.toString() ?? "",
    paidAmount: inv && inv.paidAmount > 0 ? inv.paidAmount.toString() : "",
    paidDate: inv?.paidDate ?? "",
  };
}

/** Sanitises and validates form input; returns the invoice or the first error per field. */
export function validateInvoice(values: FormValues, id: string): ValidationResult {
  const result = invoiceSchema.safeParse({
    ...values,
    id,
    invoiceNo: sanitizeText(values.invoiceNo),
    supplierName: sanitizeText(values.supplierName),
    agreedCreditDays: values.hasWrittenAgreement ? values.agreedCreditDays : "",
    paidAmount: values.paidAmount.trim() === "" ? "0" : values.paidAmount,
  });
  if (result.success) return { ok: true, invoice: result.data };
  const errors: FormErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof FormValues;
    errors[key] ??= issue.message;
  }
  return { ok: false, errors };
}
