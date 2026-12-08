import { Upload } from "lucide-react";
import Link from "next/link";
import { SECONDARY_BUTTON } from "./styles";
import { TrySampleButton } from "./try-sample-button";

export function LoadingState({ label = "Loading your data…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section
      aria-labelledby="empty-title"
      className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-zinc-300 p-8 dark:border-zinc-700"
    >
      <h2 id="empty-title" className="text-xl font-semibold">
        {title}
      </h2>
      <div className="text-zinc-700 dark:text-zinc-300">{children}</div>
      <div className="flex flex-wrap gap-3">
        <TrySampleButton />
        <Link href="/import" className={SECONDARY_BUTTON}>
          <Upload aria-hidden="true" className="h-4 w-4" />
          Upload your invoices
        </Link>
      </div>
    </section>
  );
}
