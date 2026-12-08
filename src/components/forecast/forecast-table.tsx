import { formatDate } from "@/lib/domain/dates";
import type { ForecastWeek } from "@/lib/domain/forecast";
import { formatInr } from "@/lib/domain/money";

const HEADERS = ["Week", "Receipts", "MSE payments", "Closing balance"] as const;
const NUM = "py-1 text-right tabular-nums";

/** Table alternative to the forecast chart, one row per week. */
export function ForecastTable({ weeks }: { weeks: readonly ForecastWeek[] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer font-medium text-emerald-800 dark:text-emerald-400">
        Show as table
      </summary>
      <table className="mt-2 w-full text-left">
        <caption className="sr-only">Projected cash flow by week</caption>
        <thead>
          <tr>
            {HEADERS.map((h, i) => (
              <th key={h} scope="col" className={i === 0 ? "py-1" : "py-1 text-right"}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.from} className="border-t border-zinc-200 dark:border-zinc-800">
              <td className="py-1">
                {formatDate(w.from)} – {formatDate(w.to)}
              </td>
              <td className={NUM}>{formatInr(w.inflow)}</td>
              <td className={NUM}>{formatInr(w.outflow)}</td>
              <td
                className={`${NUM} ${w.balance < 0 ? "font-semibold text-red-800 dark:text-red-300" : ""}`}
              >
                {formatInr(w.balance)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
