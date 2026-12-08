"use client";

import { AlertTriangle, ArrowRight, CheckCircle2, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useId, useMemo, useState, type FormEvent } from "react";
import { useStore } from "@/components/store-provider";
import { EmptyState, LoadingState } from "@/components/ui/page-states";
import { INPUT_CLASS, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui/styles";
import { addDays, formatDate } from "@/lib/domain/dates";
import { forecastCash } from "@/lib/domain/forecast";
import { formatInr, parseRupees } from "@/lib/domain/money";
import { cashFlowItemSchema } from "@/lib/domain/schemas";
import { sanitizeText } from "@/lib/services/sanitize";

const ForecastChart = dynamic(() => import("./forecast-chart").then((m) => m.ForecastChart), {
  ssr: false,
  loading: () => <div className="h-80 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />,
});

const HORIZONS = [30, 60, 90] as const;
const TABLE_STEP_DAYS = 7;

function OpeningBalanceForm() {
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

function InflowForm() {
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

export function ForecastView() {
  const { data, ready, assessments, dispatch } = useStore();
  const [horizon, setHorizon] = useState<number>(30);
  const asOf = data.settings.asOf;

  const forecast = useMemo(
    () =>
      forecastCash({
        openingBalance: data.openingBalance,
        inflows: data.inflows,
        assessments,
        asOf,
        horizonDays: horizon,
      }),
    [data.openingBalance, data.inflows, assessments, asOf, horizon],
  );

  if (!ready) return <LoadingState />;
  if (data.invoices.length === 0) {
    return (
      <EmptyState title="No invoices to forecast">
        <p>Load sample data or import invoices to project your cash position.</p>
      </EmptyState>
    );
  }

  const tableRows = Array.from(
    { length: Math.ceil(forecast.points.length / TABLE_STEP_DAYS) },
    (_, w) => {
      const week = forecast.points.slice(w * TABLE_STEP_DAYS, (w + 1) * TABLE_STEP_DAYS);
      const last = week[week.length - 1]!;
      return {
        from: week[0]!.date,
        to: last.date,
        inflow: week.reduce((s, p) => s + p.inflow, 0),
        outflow: week.reduce((s, p) => s + p.outflow, 0),
        balance: last.balance,
      };
    },
  );

  return (
    <div className="flex flex-col gap-8">
      <section
        aria-labelledby="cash-inputs"
        className="flex flex-col gap-6 rounded-xl border border-zinc-200 p-6 dark:border-zinc-800"
      >
        <h2 id="cash-inputs" className="text-xl font-semibold">
          Cash inputs
        </h2>
        <OpeningBalanceForm key={data.openingBalance} />
        <InflowForm />
        {data.inflows.length > 0 && (
          <table className="w-full max-w-2xl text-left text-sm">
            <caption className="mb-2 text-left font-medium">Expected receipts</caption>
            <thead>
              <tr>
                <th scope="col" className="py-1">
                  Date
                </th>
                <th scope="col" className="py-1">
                  From
                </th>
                <th scope="col" className="py-1 text-right">
                  Amount
                </th>
                <th scope="col" className="py-1">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.inflows.map((f, i) => (
                <tr
                  key={`${f.date}-${f.label}-${i}`}
                  className="border-t border-zinc-200 dark:border-zinc-800"
                >
                  <td className="py-1">{formatDate(f.date)}</td>
                  <td className="py-1">{f.label}</td>
                  <td className="py-1 text-right tabular-nums">{formatInr(f.amount)}</td>
                  <td className="py-1 text-right">
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "removeInflow", index: i })}
                      className="rounded p-1 text-zinc-600 hover:text-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-zinc-400"
                      aria-label={`Remove receipt ${f.label} on ${formatDate(f.date)}`}
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section aria-labelledby="projection" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="projection" className="text-xl font-semibold">
            Projected balance
          </h2>
          <fieldset className="flex gap-1 rounded-lg border border-zinc-300 p-1 text-sm dark:border-zinc-700">
            <legend className="sr-only">Forecast horizon</legend>
            {HORIZONS.map((h) => (
              <label
                key={h}
                className={`cursor-pointer rounded-md px-3 py-1 focus-within:ring-2 focus-within:ring-emerald-600 ${horizon === h ? "bg-emerald-700 font-semibold text-white" : ""}`}
              >
                <input
                  type="radio"
                  name="horizon"
                  value={h}
                  checked={horizon === h}
                  onChange={() => setHorizon(h)}
                  className="sr-only"
                />
                {h} days
              </label>
            ))}
          </fieldset>
        </div>

        {forecast.firstShortfallDate ? (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-red-300 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-red-800 dark:bg-red-950"
          >
            <p className="flex items-start gap-2">
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
              <span>
                Cash runs short on <strong>{formatDate(forecast.firstShortfallDate)}</strong>.
                Lowest balance <strong>{formatInr(forecast.minBalance)}</strong> on{" "}
                {formatDate(forecast.minBalanceDate)}. Use the Pay-First Plan to decide which MSE
                invoices to pay with the cash you have.
              </span>
            </p>
            <Link
              href="/plan"
              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              Open Pay-First Plan
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950"
          >
            <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
            No shortfall in the next {horizon} days.
          </p>
        )}

        <dl className="grid gap-4 sm:grid-cols-4">
          {[
            ["Payables due", formatInr(forecast.totalOutflow)],
            ["Expected receipts", formatInr(forecast.totalInflow)],
            ["Lowest balance", formatInr(forecast.minBalance)],
            [`Balance on day ${horizon}`, formatInr(forecast.closingBalance)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <dt className="text-sm text-zinc-700 dark:text-zinc-300">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <figure className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
          <figcaption className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">
            Daily balance, assuming every invoice is paid on its legal deadline (overdue ones
            today). Dashed line marks ₹0.
          </figcaption>
          <ForecastChart points={forecast.points} />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium text-emerald-800 dark:text-emerald-400">
              Show as table
            </summary>
            <table className="mt-2 w-full text-left">
              <caption className="sr-only">Projected cash flow by week</caption>
              <thead>
                <tr>
                  <th scope="col" className="py-1">
                    Week
                  </th>
                  <th scope="col" className="py-1 text-right">
                    Receipts
                  </th>
                  <th scope="col" className="py-1 text-right">
                    MSE payments
                  </th>
                  <th scope="col" className="py-1 text-right">
                    Closing balance
                  </th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((p) => (
                  <tr key={p.from} className="border-t border-zinc-200 dark:border-zinc-800">
                    <td className="py-1">
                      {formatDate(p.from)} – {formatDate(p.to)}
                    </td>
                    <td className="py-1 text-right tabular-nums">{formatInr(p.inflow)}</td>
                    <td className="py-1 text-right tabular-nums">{formatInr(p.outflow)}</td>
                    <td
                      className={`py-1 text-right tabular-nums ${p.balance < 0 ? "font-semibold text-red-800 dark:text-red-300" : ""}`}
                    >
                      {formatInr(p.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </figure>
      </section>
    </div>
  );
}
