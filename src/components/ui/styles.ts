/** Shared Tailwind class strings so every control has the same focus ring and contrast. */
export const INPUT_CLASS =
  "rounded-md border border-zinc-400 bg-white px-3 py-2 text-sm text-zinc-900 aria-[invalid=true]:border-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100";

export const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:opacity-50";

/** For actions that destroy data or need urgent attention. */
export const DANGER_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2";

export const SECONDARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-md border border-zinc-400 px-4 py-2 text-sm font-semibold hover:bg-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:border-zinc-600 dark:hover:bg-zinc-800";
