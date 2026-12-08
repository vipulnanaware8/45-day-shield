import type { Metadata } from "next";
import { LettersView } from "@/components/letters/letters-view";

export const metadata: Metadata = {
  alternates: { canonical: "/letters" },
  title: "Reminder Letters",
  description:
    "Reminder letters for micro and small suppliers citing MSMED Act Sections 15, 16 and 18.",
};

export default function Page() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Payment reminder letters</h1>
      <p className="mt-2 max-w-3xl text-zinc-700 dark:text-zinc-300">
        Generate a reminder citing the MSMED Act with Section 16 interest computed for each invoice.
      </p>
      <div className="mt-8">
        <LettersView />
      </div>
    </main>
  );
}
