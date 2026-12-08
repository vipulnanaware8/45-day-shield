"use client";

import { useId, useState, type FormEvent } from "react";
import { useStore } from "@/components/store-provider";

import { INPUT_CLASS, PRIMARY_BUTTON } from "@/components/ui/styles";
import { addDays } from "@/lib/domain/dates";

import { parseRupees } from "@/lib/domain/money";
import { cashFlowItemSchema } from "@/lib/domain/schemas";
import { sanitizeText } from "@/lib/services/sanitize";

/** Adds an expected customer receipt to the cash forecast. */
export function InflowForm() {
  const { data, dispatch } = useStore();
  const id = useId();
  const [date, setDate] = useState(() => addDays(data.settings.asOf, 7));
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = cashFlowItemSchema.safeParse({
      date,
      amount: parseRupees(amount) ?? Number.NaN,
      label: sanitizeText(label),
    });
    if (!result.success) {
      const next: Record<string, string> = {};
      for (const issue of result.error.issues) {
        next[String(issue.path[0])] ??= issue.message.startsWith("Invalid")
          ? "Enter a valid value"
          : issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    dispatch({ type: "addInflow", inflow: result.data });
    setAmount("");
    setLabel("");
  }

  const field = (key: string, labelText: string, input: React.ReactNode) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`${id}-${key}`} className="text-sm font-medium">
        {labelText}
      </label>
      {input}
      {errors[key] && (
        <p id={`${id}-${key}-error`} className="text-sm font-medium text-red-700 dark:text-red-400">
          {errors[key]}
        </p>
      )}
    </div>
  );
  const a11y = (key: string) => ({
    id: `${id}-${key}`,
    "aria-invalid": errors[key] ? (true as const) : undefined,
    "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined,
    className: INPUT_CLASS,
  });

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label="Add expected receipt"
      className="flex flex-wrap items-end gap-3"
    >
      {field(
        "date",
        "Expected on",
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          {...a11y("date")}
        />,
      )}
      {field(
        "amount",
        "Amount (₹)",
        <input
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          {...a11y("amount")}
        />,
      )}
      {field(
        "label",
        "From / description",
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Customer receipt"
          {...a11y("label")}
        />,
      )}
      <button type="submit" className={PRIMARY_BUTTON}>
        Add receipt
      </button>
    </form>
  );
}
