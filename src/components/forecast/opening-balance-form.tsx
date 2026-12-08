"use client";

import { useId, useState, type FormEvent } from "react";
import { useStore } from "@/components/store-provider";

import { INPUT_CLASS, SECONDARY_BUTTON } from "@/components/ui/styles";

import { parseRupees } from "@/lib/domain/money";

/** Editable opening cash balance used as the start of the projection. */
export function OpeningBalanceForm() {
  const { data, dispatch } = useStore();
  const id = useId();
  const [text, setText] = useState(String(data.openingBalance));
  const [error, setError] = useState("");

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = parseRupees(text);
    if (value === null) {
      setError("Enter a positive amount in rupees.");
      return;
    }
    setError("");
    dispatch({ type: "setOpeningBalance", amount: value });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium">
          Cash in bank today (₹)
        </label>
        <input
          id={id}
          inputMode="decimal"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${INPUT_CLASS} w-48`}
        />
        {error && (
          <p id={`${id}-error`} className="text-sm font-medium text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
      <button type="submit" className={SECONDARY_BUTTON}>
        Update balance
      </button>
    </form>
  );
}
