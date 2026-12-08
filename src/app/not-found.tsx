import type { Metadata } from "next";
import Link from "next/link";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui/styles";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="text-zinc-700 dark:text-zinc-300">
        The page you asked for does not exist. Check the address, or start from the dashboard.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/dashboard" className={PRIMARY_BUTTON}>
          Open dashboard
        </Link>
        <Link href="/" className={SECONDARY_BUTTON}>
          Go to home
        </Link>
      </div>
    </main>
  );
}
