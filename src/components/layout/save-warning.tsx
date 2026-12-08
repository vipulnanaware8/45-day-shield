"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useStore } from "@/components/store-provider";

/** Tells the user when changes are not being kept, e.g. browser storage is full or blocked. */
export function SaveWarning() {
  const { saveFailed } = useStore();
  if (!saveFailed) return null;
  return (
    <div
      role="alert"
      className="border-b border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950"
    >
      <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-3 text-sm sm:px-6">
        <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Your latest changes could not be saved in this browser (storage is full or blocked), so
          they will be lost when you close this tab.{" "}
          <Link href="/import" className="font-semibold underline underline-offset-2">
            Export your invoices
          </Link>{" "}
          to keep a copy.
        </span>
      </p>
    </div>
  );
}
