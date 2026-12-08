import type { Metadata } from "next";
import { ImportView } from "@/components/import/import-view";

export const metadata: Metadata = {
  alternates: { canonical: "/import" },
  title: "Import invoices",
  description: "Upload a CSV of purchase invoices, load sample data or add invoices manually.",
};

export default function ImportPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Import invoices</h1>
      <p className="mt-2 text-zinc-700 dark:text-zinc-300">
        Everything is processed in your browser. Your invoice data is never uploaded to a server.
      </p>
      <div className="mt-8">
        <ImportView />
      </div>
    </main>
  );
}
