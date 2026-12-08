import type { Metadata } from "next";
import { ForecastView } from "@/components/forecast/forecast-view";

export const metadata: Metadata = {
  alternates: { canonical: "/forecast" },
  title: "Cash Forecast",
  description: "Daily cash projection with MSME payments scheduled on their legal deadlines.",
};

export default function Page() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Cash forecast</h1>
      <p className="mt-2 max-w-3xl text-zinc-700 dark:text-zinc-300">
        Every unpaid invoice is scheduled on its legal deadline. Add expected receipts to see when
        cash runs short.
      </p>
      <div className="mt-8">
        <ForecastView />
      </div>
    </main>
  );
}
