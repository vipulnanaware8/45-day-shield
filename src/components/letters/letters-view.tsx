"use client";

import { Copy, Download, Info, Printer } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useStore } from "@/components/store-provider";
import { EmptyState, LoadingState } from "@/components/ui/page-states";
import { INPUT_CLASS, SECONDARY_BUTTON } from "@/components/ui/styles";
import { MAX_TEXT_LENGTH } from "@/lib/domain/constants";
import { type LetterTone, buildReminderLetter, letterItems } from "@/lib/domain/letters";
import { formatInr } from "@/lib/domain/money";
import { readAiConfig } from "@/lib/services/ai/config";
import { createGeminiGenerator } from "@/lib/services/ai/gemini";
import type { TextGenerator } from "@/lib/services/ai/translate";
import { downloadText } from "@/lib/services/download";
import { sanitizeText } from "@/lib/services/sanitize";
import { LetterTranslator } from "./letter-translator";

const TONES: ReadonlyArray<[LetterTone, string, string]> = [
  ["POLITE", "Polite reminder", "First follow-up, relationship-friendly"],
  ["FIRM", "Firm reminder", "Asks for payment with interest within 7 days"],
  ["LEGAL", "Legal notice", "Warns of a reference to the MSE Facilitation Council"],
];

const aiConfig = readAiConfig();
const defaultGenerator = aiConfig ? createGeminiGenerator(aiConfig) : null;

/** `generate` is null when Gemini is not configured, which hides translation. */
export function LettersView({ generate = defaultGenerator }: { generate?: TextGenerator | null }) {
  const { data, ready, assessments } = useStore();
  const fromId = useId();
  const partyId = useId();
  const [fromName, setFromName] = useState("");
  const [party, setParty] = useState("");
  const [tone, setTone] = useState<LetterTone>("POLITE");
  const [copied, setCopied] = useState("");

  const parties = useMemo(() => {
    const totals = new Map<string, number>();
    for (const a of assessments) {
      if (a.covered && a.outstanding > 0) {
        totals.set(
          a.invoice.supplierName,
          (totals.get(a.invoice.supplierName) ?? 0) + a.outstanding,
        );
      }
    }
    return [...totals.entries()].sort((x, y) => y[1] - x[1]);
  }, [assessments]);

  const selectedParty = party || parties[0]?.[0] || "";
  const sender = sanitizeText(fromName).slice(0, MAX_TEXT_LENGTH) || "[Your business name]";

  const partyAssessments = useMemo(
    () => assessments.filter((a) => a.invoice.supplierName === selectedParty),
    [assessments, selectedParty],
  );

  const letter = useMemo(
    () =>
      buildReminderLetter({
        tone,
        fromName: sender,
        toName: selectedParty,
        assessments: partyAssessments,
        bankRate: data.settings.bankRate,
        date: data.settings.asOf,
      }),
    [tone, sender, selectedParty, partyAssessments, data.settings.bankRate, data.settings.asOf],
  );

  if (!ready) return <LoadingState />;
  if (data.invoices.length === 0) {
    return (
      <EmptyState title="No invoices yet">
        <p>Load sample data or import your receivables to generate reminder letters.</p>
      </EmptyState>
    );
  }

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
    <div className="flex flex-col gap-8">
      <p className="no-print flex items-start gap-2 rounded-xl border border-sky-300 bg-sky-50 p-4 text-sm dark:border-sky-800 dark:bg-sky-950">
        <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          For <strong>micro and small suppliers</strong>: import your receivables with the
          customer&apos;s name in the party column and your Udyam number on each row. Letters list
          only unpaid invoices covered by the MSMED Act, with interest computed under Section 16. A
          polite reminder also lists invoices not yet due; firm and legal letters list only overdue
          ones.
        </span>
      </p>

      <section aria-labelledby="letter-options" className="no-print flex flex-col gap-5">
        <h2 id="letter-options" className="sr-only">
          Letter options
        </h2>
        <div className="flex flex-wrap gap-6">
          <div className="flex flex-col gap-1">
            <label htmlFor={fromId} className="text-sm font-medium">
              Your business name
            </label>
            <input
              id={fromId}
              value={fromName}
              maxLength={MAX_TEXT_LENGTH}
              onChange={(e) => setFromName(e.target.value)}
              placeholder="Shree Ganesh Precision Works"
              autoComplete="organization"
              className={`${INPUT_CLASS} w-72`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={partyId} className="text-sm font-medium">
              Send to
            </label>
            <select
              id={partyId}
              value={selectedParty}
              onChange={(e) => setParty(e.target.value)}
              className={`${INPUT_CLASS} w-80`}
              disabled={parties.length === 0}
            >
              {parties.map(([name, total]) => (
                <option key={name} value={name}>
                  {name} — {formatInr(total)} due
                </option>
              ))}
            </select>
          </div>
        </div>
        <fieldset className="flex flex-wrap gap-3">
          <legend className="mb-2 text-sm font-medium">Tone</legend>
          {TONES.map(([value, label, hint]) => (
            <label
              key={value}
              className={`flex cursor-pointer flex-col rounded-lg border px-4 py-2 text-sm focus-within:ring-2 focus-within:ring-emerald-600 ${tone === value ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950" : "border-zinc-300 dark:border-zinc-700"}`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="tone"
                  value={value}
                  checked={tone === value}
                  onChange={() => setTone(value)}
                  className="h-4 w-4 accent-emerald-700"
                />
                {label}
              </span>
              <span className="text-xs text-zinc-600 dark:text-zinc-400">{hint}</span>
            </label>
          ))}
        </fieldset>
      </section>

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
              onClick={() =>
                letter &&
                downloadText(
                  `reminder-${selectedParty.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.txt`,
                  letter.body,
                )
              }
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
            {tone !== "POLITE" && letterItems(partyAssessments, "POLITE").length > 0
              ? "Nothing is overdue for this party yet. A firm reminder or legal notice can only cite invoices past their legal deadline — send a polite reminder instead."
              : "No MSMED-covered invoice is outstanding for this party — there is nothing to remind them about."}
          </p>
        )}
      </section>

      {letter && generate && (
        <LetterTranslator key={letter.body} letter={letter.body} generate={generate} />
      )}
    </div>
  );
}
