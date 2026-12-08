"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { ENTERPRISE_TYPES, MSME_CATEGORIES } from "@/lib/domain/schemas";
import type { Invoice } from "@/lib/domain/types";
import { type FieldControlProps, FormField } from "@/components/ui/form-field";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui/styles";
import { type FormErrors, type FormValues, toValues, validateInvoice } from "./invoice-form-model";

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
  const [errors, setErrors] = useState<FormErrors>({});

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateInvoice(values, initial?.id ?? crypto.randomUUID());
    if (!result.ok) {
      setErrors(result.errors);
      document.getElementById(`${formId}-${Object.keys(result.errors)[0]}`)?.focus();
      return;
    }
    setErrors({});
    onSubmit(result.invoice);
    if (!initial) setValues(toValues());
  }

  const field = (
    key: keyof FormValues,
    label: string,
    input: (props: FieldControlProps) => ReactNode,
    hint?: string,
  ) => (
    <FormField id={`${formId}-${key}`} label={label} hint={hint} error={errors[key]}>
      {input}
    </FormField>
  );

  const text = (key: keyof FormValues, type = "text", extra: Record<string, string> = {}) =>
    function renderInput(props: FieldControlProps) {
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
