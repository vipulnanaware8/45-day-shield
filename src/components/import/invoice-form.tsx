"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { ENTERPRISE_TYPES, MSME_CATEGORIES, invoiceSchema } from "@/lib/domain/schemas";
import type { Invoice } from "@/lib/domain/types";
import { sanitizeText } from "@/lib/services/sanitize";
import { INPUT_CLASS, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui/styles";

type FormValues = Record<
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

type Errors = Partial<Record<keyof FormValues, string>>;

function toValues(inv?: Invoice): FormValues {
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

const LABELS: Record<string, string> = {
  MICRO: "Micro",
  SMALL: "Small",
  MEDIUM: "Medium",
  NONE: "Not an MSME",
  MANUFACTURER: "Manufacturer",
  SERVICE: "Service provider",
  TRADER: "Trader",
};

interface InvoiceFormProps {
  initial?: Invoice;
  onSubmit: (invoice: Invoice) => void;
  onCancel?: () => void;
}

export function InvoiceForm({ initial, onSubmit, onCancel }: InvoiceFormProps) {
  const formId = useId();
  const [values, setValues] = useState<FormValues>(() => toValues(initial));
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = {
      ...values,
      id: initial?.id ?? crypto.randomUUID(),
      invoiceNo: sanitizeText(values.invoiceNo),
      supplierName: sanitizeText(values.supplierName),
      agreedCreditDays: values.hasWrittenAgreement ? values.agreedCreditDays : "",
      paidAmount: values.paidAmount.trim() === "" ? "0" : values.paidAmount,
    };
    const result = invoiceSchema.safeParse(candidate);
    if (!result.success) {
      const next: Errors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof FormValues;
        next[key] ??= issue.message;
      }
      setErrors(next);
      const firstInvalid = document.getElementById(`${formId}-${Object.keys(next)[0]}`);
      firstInvalid?.focus();
      return;
    }
    setErrors({});
    onSubmit(result.data);
    if (!initial) setValues(toValues());
  }

  const field = (
    key: keyof FormValues,
    label: string,
    input: (props: InputProps) => ReactNode,
    hint?: string,
  ) => {
    const id = `${formId}-${key}`;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [hint ? hintId : null, errors[key] ? errorId : null]
      .filter(Boolean)
      .join(" ");
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {input({
          id,
          "aria-invalid": errors[key] ? true : undefined,
          "aria-describedby": describedBy || undefined,
          className: INPUT_CLASS,
        })}
        {hint && (
          <p id={hintId} className="text-xs text-zinc-600 dark:text-zinc-400">
            {hint}
          </p>
        )}
        {errors[key] && (
          <p id={errorId} className="text-sm font-medium text-red-700 dark:text-red-400">
            {errors[key]}
          </p>
        )}
      </div>
    );
  };

  const text = (key: keyof FormValues, type = "text", extra: Record<string, string> = {}) =>
    function renderInput(props: InputProps) {
      return (
        <input
          {...props}
          {...extra}
          type={type}
          value={values[key] as string}
          onChange={(e) => set(key, e.target.value)}
        />
      );
    };

  return (
    <form onSubmit={handleSubmit} noValidate aria-label={initial ? "Edit invoice" : "Add invoice"}>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("invoiceNo", "Invoice number", text("invoiceNo"))}
        {field(
          "supplierName",
          "Supplier name",
          text("supplierName", "text", { autoComplete: "organization" }),
        )}
        {field(
          "udyamNo",
          "Udyam registration number",
          text("udyamNo", "text", { placeholder: "UDYAM-MH-26-0012345" }),
          "Leave blank if the supplier is not registered.",
        )}
        {field("msmeCategory", "MSME category", (props) => (
          <select
            {...props}
            value={values.msmeCategory}
            onChange={(e) => set("msmeCategory", e.target.value)}
          >
            {MSME_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {LABELS[c]}
              </option>
            ))}
          </select>
        ))}
        {field("enterpriseType", "Enterprise type", (props) => (
          <select
            {...props}
            value={values.enterpriseType}
            onChange={(e) => set("enterpriseType", e.target.value)}
          >
            {ENTERPRISE_TYPES.map((c) => (
              <option key={c} value={c}>
                {LABELS[c]}
              </option>
            ))}
          </select>
        ))}
        {field("amount", "Invoice amount (₹)", text("amount", "text", { inputMode: "decimal" }))}
        {field("invoiceDate", "Invoice date", text("invoiceDate", "date"))}
        {field(
          "acceptanceDate",
          "Acceptance / delivery date",
          text("acceptanceDate", "date"),
          "Optional. Defaults to the invoice date.",
        )}
        <div className="flex items-center gap-2 sm:col-span-2">
          <input
            id={`${formId}-hasWrittenAgreement`}
            type="checkbox"
            checked={values.hasWrittenAgreement}
            onChange={(e) => set("hasWrittenAgreement", e.target.checked)}
            className="h-4 w-4 accent-emerald-700"
          />
          <label htmlFor={`${formId}-hasWrittenAgreement`} className="text-sm font-medium">
            Written agreement on credit period (otherwise the 15-day rule applies)
          </label>
        </div>
        {values.hasWrittenAgreement &&
          field(
            "agreedCreditDays",
            "Agreed credit days",
            text("agreedCreditDays", "number", { min: "0", max: "365", inputMode: "numeric" }),
            "The law caps this at 45 days.",
          )}
        {field(
          "paidAmount",
          "Amount paid (₹)",
          text("paidAmount", "text", { inputMode: "decimal" }),
          "Optional.",
        )}
        {field(
          "paidDate",
          "Payment date",
          text("paidDate", "date"),
          "Required if an amount is paid.",
        )}
      </div>
      <div className="mt-6 flex gap-3">
        <button type="submit" className={PRIMARY_BUTTON}>
          {initial ? "Save changes" : "Add invoice"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={SECONDARY_BUTTON}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

interface InputProps {
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
  className: string;
}
