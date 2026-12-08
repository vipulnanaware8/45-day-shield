import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = {
  alternates: { canonical: "/dashboard" },
  title: "Dashboard",
  description: "Section 43B(h) exposure, deadlines and Sec 16 interest across your MSME payables.",
};

export default function DashboardPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Compliance dashboard</h1>
      <div className="mt-4">
        <DashboardView />
      </div>
    </main>
  );
}
