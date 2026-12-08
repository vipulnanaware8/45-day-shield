import type { RowError } from "@/lib/services/csv";

const MAX_SHOWN = 50;

export function ImportErrors({ errors }: { errors: readonly RowError[] }) {
  if (errors.length === 0) return null;
  const shown = errors.slice(0, MAX_SHOWN);
  return (
    <div className="overflow-x-auto rounded-lg border border-red-300 dark:border-red-800">
      <table className="w-full text-left text-sm">
        <caption className="bg-red-50 px-3 py-2 text-left font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
          {errors.length} problem{errors.length === 1 ? "" : "s"} found
          {errors.length > MAX_SHOWN ? ` (showing first ${MAX_SHOWN})` : ""}. Fix these rows and
          upload again; valid rows were imported.
        </caption>
        <thead className="bg-zinc-50 dark:bg-zinc-900">
          <tr>
            <th scope="col" className="px-3 py-2">
              Row
            </th>
            <th scope="col" className="px-3 py-2">
              Column
            </th>
            <th scope="col" className="px-3 py-2">
              Problem
            </th>
          </tr>
        </thead>
        <tbody>
          {shown.map((e, i) => (
            <tr
              key={`${e.row}-${e.field}-${i}`}
              className="border-t border-zinc-200 dark:border-zinc-800"
            >
              <td className="px-3 py-2 tabular-nums">{e.row === 0 ? "File" : e.row}</td>
              <td className="px-3 py-2 font-mono">{e.field}</td>
              <td className="px-3 py-2">{e.message}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
