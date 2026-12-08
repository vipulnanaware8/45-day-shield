/** Shared table building blocks so every data table looks and reads the same. */

export const CELL = "px-3 py-2";
export const NUM_CELL = `${CELL} text-right tabular-nums`;
export const ROW = "border-t border-zinc-200 dark:border-zinc-800";
export const HEAD = "bg-zinc-50 dark:bg-zinc-900";

export interface Column {
  label: string;
  /** Right-aligned with tabular figures. */
  numeric?: boolean;
}

/** Header row with `scope="col"` cells. */
export function TableHeader({ columns }: { columns: readonly Column[] }) {
  return (
    <thead className={HEAD}>
      <tr>
        {columns.map((c) => (
          <th key={c.label} scope="col" className={c.numeric ? `${CELL} text-right` : CELL}>
            {c.label}
          </th>
        ))}
      </tr>
    </thead>
  );
}

/** Row header with a name and a muted second line (e.g. invoice or Udyam number). */
export function NameCell({ name, detail }: { name: string; detail?: string }) {
  return (
    <th scope="row" className={`${CELL} font-normal`}>
      <span className="block font-medium">{name}</span>
      {detail && <span className="block text-xs text-zinc-600 dark:text-zinc-400">{detail}</span>}
    </th>
  );
}
