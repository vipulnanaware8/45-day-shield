"use client";

import { useId, useState, type FormEvent } from "react";
import { useStore } from "@/components/store-provider";
import { LoadingState } from "@/components/ui/page-states";
import { INPUT_CLASS, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui/styles";
import { todayIso } from "@/lib/domain/dates";
import { settingsSchema } from "@/lib/domain/schemas";
import type { Settings } from "@/lib/domain/types";

/** Common effective tax rates (base + surcharge + 4% cess). */
const TAX_PRESETS: ReadonlyArray<[string, number]> = [
  ["Company, Sec 115BAA — 25.168%", 0.25168],
  ["Firm / LLP, income ≤ ₹1 Cr — 31.2%", 0.312],
  ["Firm / LLP, income > ₹1 Cr — 34.944%", 0.34944],
];

type Errors = Partial<Record<keyof Settings, string>>;

const toPercent = (fraction: number) => String(Math.round(fraction * 100_000) / 1000);

function SettingsFields({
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
  const [errors, setErrors] = useState<Errors>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = settingsSchema.safeParse({
      taxRate: taxRate.trim() === "" ? Number.NaN : Number(taxRate) / 100,
      bankRate: bankRate.trim() === "" ? Number.NaN : Number(bankRate) / 100,
      dueSoonDays,
      asOf,
    });
    if (!result.success) {
      const next: Errors = {};
      for (const issue of result.error.issues) {
        next[issue.path[0] as keyof Settings] ??= issue.message.replace(
          /Invalid input.*/,
          "Enter a valid number",
        );
      }
      setErrors(next);
      onSaved("");
      return;
    }
    setErrors({});
    dispatch({ type: "updateSettings", settings: result.data });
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

export function SettingsForm() {
  const { data, ready } = useStore();
  const [message, setMessage] = useState("");
  if (!ready) return <LoadingState label="Loading settings…" />;
  return (
    <>
      {/* Re-mount the fields when stored settings change elsewhere (e.g. sample data loaded). */}
      <SettingsFields
        key={JSON.stringify(data.settings)}
        initial={data.settings}
        onSaved={setMessage}
      />
      <p
        role="status"
        aria-live="polite"
        className="mt-4 text-sm text-emerald-800 dark:text-emerald-400"
      >
        {message}
      </p>
    </>
  );
}
