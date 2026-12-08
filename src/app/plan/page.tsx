import type { Metadata } from "next";
import { PlanView } from "@/components/plan/plan-view";

export const metadata: Metadata = {
  alternates: { canonical: "/plan" },
  title: "Pay-First Plan",
  description:
    "Decide which MSE invoices to pay first to protect the most tax deduction and stop the most Sec 16 interest.",
};

export default function Page() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Pay-First Plan</h1>
      <p className="mt-2 max-w-3xl text-zinc-700 dark:text-zinc-300">
        Enter the cash you can spend. The optimiser allocates it across overdue and due-soon
        invoices from micro and small suppliers.
      </p>
      <div className="mt-8">
        <PlanView />
      </div>
    </main>
  );
}
