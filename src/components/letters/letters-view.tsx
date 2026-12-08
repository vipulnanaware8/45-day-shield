"use client";

import { Info } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useStore } from "@/components/store-provider";
import { EmptyState, LoadingState } from "@/components/ui/page-states";
import { INPUT_CLASS } from "@/components/ui/styles";
import { MAX_TEXT_LENGTH } from "@/lib/domain/constants";
import { type LetterTone, buildReminderLetter, letterItems } from "@/lib/domain/letters";
import { formatInr } from "@/lib/domain/money";
import { readAiConfig } from "@/lib/services/ai/config";
import { createGeminiGenerator } from "@/lib/services/ai/gemini";
import type { TextGenerator } from "@/lib/services/ai/translate";
import { sanitizeText } from "@/lib/services/sanitize";
import { LetterPreview } from "./letter-preview";
import { LetterTranslator } from "./letter-translator";
import { outstandingByParty } from "./parties";
import { ToneSelector } from "./tone-selector";

const aiConfig = readAiConfig();
const defaultGenerator = aiConfig ? createGeminiGenerator(aiConfig) : null;

const NOTHING_OVERDUE =
  "Nothing is overdue for this party yet. A firm reminder or legal notice can only cite invoices past their legal deadline — send a polite reminder instead.";
const NOTHING_OUTSTANDING =
  "No MSMED-covered invoice is outstanding for this party — there is nothing to remind them about.";

/** `generate` is null when Gemini is not configured, which hides translation. */
export function LettersView({ generate = defaultGenerator }: { generate?: TextGenerator | null }) {
  const { data, ready, assessments } = useStore();
  const fromId = useId();
  const partyId = useId();
  const [fromName, setFromName] = useState("");
  const [party, setParty] = useState("");
  const [tone, setTone] = useState<LetterTone>("POLITE");
  const { bankRate, asOf } = data.settings;

  const parties = useMemo(() => outstandingByParty(assessments), [assessments]);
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
        bankRate,
        date: asOf,
      }),
    [tone, sender, selectedParty, partyAssessments, bankRate, asOf],
  );

  if (!ready) return <LoadingState />;
  if (data.invoices.length === 0) {
    return (
      <EmptyState title="No invoices yet">
        <p>Load sample data or import your receivables to generate reminder letters.</p>
      </EmptyState>
    );
  }

  const emptyMessage =
    tone !== "POLITE" && letterItems(partyAssessments, "POLITE").length > 0
      ? NOTHING_OVERDUE
      : NOTHING_OUTSTANDING;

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
        <ToneSelector tone={tone} onChange={setTone} />
      </section>

      <LetterPreview letter={letter} party={selectedParty} emptyMessage={emptyMessage} />

      {letter && generate && (
        <LetterTranslator key={letter.body} letter={letter.body} generate={generate} />
      )}
    </div>
  );
}
