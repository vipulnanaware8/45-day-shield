import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings/settings-form";

export const metadata: Metadata = {
  alternates: { canonical: "/settings" },
  title: "Settings",
  description: "Tax rate, RBI bank rate, due-soon window and analysis date.",
};

export default function SettingsPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      <p className="mt-2 max-w-2xl text-zinc-700 dark:text-zinc-300">
        These assumptions drive every calculation. They are saved in this browser only.
      </p>
      <div className="mt-8">
        <SettingsForm />
      </div>
    </main>
  );
}
