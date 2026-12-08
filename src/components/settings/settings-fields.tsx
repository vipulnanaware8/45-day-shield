"use client";

import { useId, useState, type FormEvent } from "react";
import { useStore } from "@/components/store-provider";

import { INPUT_CLASS, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui/styles";
import { todayIso } from "@/lib/domain/dates";
import type { Settings } from "@/lib/domain/types";

import { type SettingsErrors, TAX_PRESETS, parseSettingsInput, toPercent } from "./settings-model";

/** Editable tax rate, bank rate, due-soon window and as-of date. */
export function SettingsFields({
  initial,
  onSaved,
}: {
  initial: Settings;
  onSaved: (message: string) => void;
}) {
  const { dispatch } = useStore();
  const id = useId();
  const [taxRate, setTaxRate] = useState(toPercent(initial.taxRate));
  const [bankRate, setBankRate] = useState(toPercent(initial.bankRate));
  const [dueSoonDays, setDueSoonDays] = useState(String(initial.dueSoonDays));
  const [asOf, setAsOf] = useState(initial.asOf);
  const [errors, setErrors] = useState<SettingsErrors>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parseSettingsInput({ taxRate, bankRate, dueSoonDays, asOf });
    if (!result.ok) {
      setErrors(result.errors);
      onSaved("");
      return;
    }
    setErrors({});
    dispatch({ type: "updateSettings", settings: result.settings });
    onSaved("Settings saved. All figures have been recalculated.");
  }

  const describe = (key: keyof Settings, hint: string) => ({
    "aria-describedby": `${id}-${key}-hint${errors[key] ? ` ${id}-${key}-error` : ""}`,
    "aria-invalid": errors[key] ? (true as const) : undefined,
    hint: (
      <>
        <p id={`${id}-${key}-hint`} className="text-xs text-zinc-600 dark:text-zinc-400">
          {hint}
        </p>
        {errors[key] && (
          <p
            id={`${id}-${key}-error`}
            className="text-sm font-medium text-red-700 dark:text-red-400"
          >
            {errors[key]}
          </p>
        )}
      </>
    ),
  });

  const tax = describe("taxRate", "Your marginal rate including surcharge and cess.");
  const bank = describe(
    "bankRate",
    "Sec 16 interest = 3 × this rate, compounded monthly. Check the current RBI bank rate.",
  );
  const soon = describe("dueSoonDays", "Invoices due within this many days are flagged.");
  const date = describe(
    "asOf",
    "Time-travel: see what your position will look like on any date, e.g. 31 March.",
  );

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-taxRate`} className="text-sm font-medium">
          Effective tax rate (%)
        </label>
        <input
          id={`${id}-taxRate`}
          inputMode="decimal"
          value={taxRate}
          onChange={(e) => setTaxRate(e.target.value)}
          className={INPUT_CLASS}
          aria-describedby={tax["aria-describedby"]}
          aria-invalid={tax["aria-invalid"]}
        />
        <div className="flex flex-wrap gap-2 pt-1" role="group" aria-label="Tax rate presets">
          {TAX_PRESETS.map(([label, value]) => (
            <button
              key={label}
              type="button"
              className="rounded-full border border-zinc-400 px-3 py-1 text-xs hover:bg-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-zinc-600 dark:hover:bg-zinc-800"
              onClick={() => setTaxRate(toPercent(value))}
            >
              {label}
            </button>
          ))}
        </div>
        {tax.hint}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-bankRate`} className="text-sm font-medium">
          RBI bank rate (%)
        </label>
        <input
          id={`${id}-bankRate`}
          inputMode="decimal"
          value={bankRate}
          onChange={(e) => setBankRate(e.target.value)}
          className={INPUT_CLASS}
          aria-describedby={bank["aria-describedby"]}
          aria-invalid={bank["aria-invalid"]}
        />
        {bank.hint}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-dueSoonDays`} className="text-sm font-medium">
          “Due soon” window (days)
        </label>
        <input
          id={`${id}-dueSoonDays`}
          type="number"
          min={0}
          max={60}
          value={dueSoonDays}
          onChange={(e) => setDueSoonDays(e.target.value)}
          className={INPUT_CLASS}
          aria-describedby={soon["aria-describedby"]}
          aria-invalid={soon["aria-invalid"]}
        />
        {soon.hint}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-asOf`} className="text-sm font-medium">
          Analyse as of
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id={`${id}-asOf`}
            type="date"
            value={asOf}
            onChange={(e) => setAsOf(e.target.value)}
            className={INPUT_CLASS}
            aria-describedby={date["aria-describedby"]}
            aria-invalid={date["aria-invalid"]}
          />
          <button type="button" className={SECONDARY_BUTTON} onClick={() => setAsOf(todayIso())}>
            Today
          </button>
        </div>
        {date.hint}
      </div>

      <div className="flex items-center gap-4">
        <button type="submit" className={PRIMARY_BUTTON}>
          Save settings
        </button>
      </div>
    </form>
  );
}
