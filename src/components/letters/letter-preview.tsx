import { Copy, Download, Printer } from "lucide-react";
import { useState } from "react";
import { SECONDARY_BUTTON } from "@/components/ui/styles";
import type { Letter } from "@/lib/domain/letters";
import { formatInr } from "@/lib/domain/money";
import { downloadText } from "@/lib/services/download";

interface LetterPreviewProps {
  letter: Letter | null;
  /** Recipient name, used for the download file name. */
  party: string;
  /** Shown instead of the letter when there is nothing to send. */
  emptyMessage: string;
}

function fileName(party: string): string {
  return `reminder-${party.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.txt`;
}

/** The generated letter with copy, download and print actions. */
export function LetterPreview({ letter, party, emptyMessage }: LetterPreviewProps) {
  const [copied, setCopied] = useState("");

  async function copy() {
    if (!letter) return;
    try {
      await navigator.clipboard.writeText(letter.body);
      setCopied("Letter copied to the clipboard.");
    } catch {
      setCopied("Copy failed — select the text and copy it manually.");
    }
  }

  return (
    <section aria-labelledby="letter-preview" className="flex flex-col gap-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <h2 id="letter-preview" className="text-xl font-semibold">
          Preview
        </h2>
        <div className="flex gap-2">
          <button type="button" className={SECONDARY_BUTTON} disabled={!letter} onClick={copy}>
            <Copy aria-hidden="true" className="h-4 w-4" />
            Copy
          </button>
          <button
            type="button"
            className={SECONDARY_BUTTON}
            disabled={!letter}
            onClick={() => letter && downloadText(fileName(party), letter.body)}
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Download .txt
          </button>
          <button
            type="button"
            className={SECONDARY_BUTTON}
            disabled={!letter}
            onClick={() => window.print()}
          >
            <Printer aria-hidden="true" className="h-4 w-4" />
            Print
          </button>
        </div>
      </div>
      <p
        role="status"
        aria-live="polite"
        className="no-print text-sm text-emerald-800 dark:text-emerald-400"
      >
        {copied}
      </p>
      {letter ? (
        <>
          <p className="no-print text-sm text-zinc-700 dark:text-zinc-300">
            {letter.invoiceCount} invoice{letter.invoiceCount === 1 ? "" : "s"} ·{" "}
            {formatInr(letter.totalOutstanding)} outstanding · {formatInr(letter.totalInterest)}{" "}
            interest
          </p>
          <pre
            aria-label="Letter text"
            className="overflow-x-auto rounded-xl border border-zinc-200 bg-white p-6 font-sans text-sm leading-6 whitespace-pre-wrap text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {letter.body}
          </pre>
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-zinc-300 p-6 dark:border-zinc-700">
          {emptyMessage}
        </p>
      )}
    </section>
  );
}
