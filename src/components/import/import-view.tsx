"use client";

import { Download, FlaskConical, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/store-provider";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui/styles";
import { invoicesToCsv } from "@/lib/services/csv";
import { downloadText } from "@/lib/services/download";
import { FileImport } from "./file-import";
import { InvoiceForm } from "./invoice-form";

export function ImportView() {
  const { data, ready, dispatch, loadSample, clearAll } = useStore();
  const [notice, setNotice] = useState("");
  const count = data.invoices.length;
  const invoicesText = `${count} invoice${count === 1 ? "" : "s"}`;

  return (
    <div className="flex flex-col gap-10">
      <div role="status" aria-live="polite" className="sr-only">
        {notice}
      </div>

      <section
        aria-labelledby="quick-start"
        className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800"
      >
        <h2 id="quick-start" className="text-xl font-semibold">
          Quick start
        </h2>
        <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
          {ready ? `You have ${invoicesText} loaded.` : "Loading your saved data…"}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <ConfirmButton
            className={PRIMARY_BUTTON}
            disabled={!ready}
            requireConfirmation={count > 0}
            question={`Replace your ${invoicesText} with the sample data?`}
            confirmLabel="Replace with sample"
            onConfirm={() => {
              loadSample();
              setNotice("Sample data loaded.");
            }}
          >
            <FlaskConical aria-hidden="true" className="h-4 w-4" />
            Load sample data
          </ConfirmButton>
          <a href="/template.csv" download className={SECONDARY_BUTTON}>
            <Download aria-hidden="true" className="h-4 w-4" />
            Download CSV template
          </a>
          {count > 0 && (
            <>
              <button
                type="button"
                className={SECONDARY_BUTTON}
                onClick={() =>
                  downloadText("invoices.csv", invoicesToCsv(data.invoices), "text/csv")
                }
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                Export invoices
              </button>
              <ConfirmButton
                className={SECONDARY_BUTTON}
                question={`Delete all ${invoicesText} from this browser? This cannot be undone.`}
                confirmLabel="Delete everything"
                onConfirm={() => {
                  clearAll();
                  setNotice("All data cleared from this browser.");
                }}
              >
                <Trash2 aria-hidden="true" className="h-4 w-4" />
                Clear all data
              </ConfirmButton>
              <Link href="/dashboard" className={PRIMARY_BUTTON}>
                Open dashboard →
              </Link>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="upload" className="flex flex-col gap-4">
        <h2 id="upload" className="text-xl font-semibold">
          Upload invoices (CSV)
        </h2>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          Upload a CSV from Excel or Zoho Books, or a Tally Day Book / Purchase Register exported as
          XML (purchase vouchers are imported). Common CSV column names such as “Bill No”, “Party
          Name” and “Bill Date” are recognised. Dates may be dd/mm/yyyy.
        </p>
        <FileImport
          disabled={!ready}
          onImport={(invoices, mode) => {
            dispatch({ type: "importInvoices", invoices, mode });
            setNotice(`${invoices.length} invoices imported.`);
          }}
        />
      </section>

      <section aria-labelledby="manual" className="flex flex-col gap-4">
        <h2 id="manual" className="text-xl font-semibold">
          Add an invoice manually
        </h2>
        <InvoiceForm
          onSubmit={(invoice) => {
            dispatch({ type: "upsertInvoice", invoice });
            setNotice(`Invoice ${invoice.invoiceNo} added.`);
          }}
        />
      </section>
    </div>
  );
}
