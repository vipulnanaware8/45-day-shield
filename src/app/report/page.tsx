import type { Metadata } from "next";
import { ReportView } from "@/components/report/report-view";

export const metadata: Metadata = {
  title: "43B(h) Report",
  description:
    "Supplier-wise Section 43B(h) disallowance statement for tax audit (Form 3CD clause 22).",
};

export default function Page() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Section 43B(h) report</h1>
      <p className="mt-2 max-w-3xl text-zinc-700 dark:text-zinc-300">
        Supplier-wise statement of amounts disallowed and still recoverable, ready for your tax
        auditor.
      </p>
      <div className="mt-8">
        <ReportView />
      </div>
    </main>
  );
}
