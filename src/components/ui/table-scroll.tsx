import type { ReactNode } from "react";

/**
 * Horizontal scroll container for wide tables. It is focusable and named so keyboard users
 * can scroll it with the arrow keys (WCAG 2.1.1).
 */
export function TableScroll({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto rounded-xl border border-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-zinc-800"
    >
      {children}
    </div>
  );
}
