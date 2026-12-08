"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui/styles";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Stays on the device: there is no remote error reporting, by design (privacy).
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold">Something went wrong</h1>
      <p role="alert" className="text-zinc-700 dark:text-zinc-300">
        This page hit an unexpected error. Your invoices are stored only in this browser and have
        not been changed.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={PRIMARY_BUTTON} onClick={() => retry()}>
          Try again
        </button>
        <Link href="/" className={SECONDARY_BUTTON}>
          Go to home
        </Link>
      </div>
    </main>
  );
}
