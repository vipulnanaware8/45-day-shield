"use client";

import { Languages } from "lucide-react";
import { useId, useState } from "react";
import { INPUT_CLASS, SECONDARY_BUTTON } from "@/components/ui/styles";
import {
  LANGUAGE_CODES,
  LETTER_LANGUAGES,
  type LetterLanguage,
  type TextGenerator,
  TranslationError,
  translateLetter,
} from "@/lib/services/ai/translate";

type Result =
  | { state: "idle" }
  | { state: "busy" }
  | { state: "done"; text: string; language: LetterLanguage }
  | { state: "error"; message: string };

/**
 * Translates the previewed letter with Gemini. Give it `key={letter}` so a stale
 * translation is discarded whenever the letter changes.
 */
export function LetterTranslator({
  letter,
  generate,
}: {
  letter: string;
  generate: TextGenerator;
}) {
  const languageId = useId();
  const noticeId = useId();
  const [language, setLanguage] = useState<LetterLanguage>("Hindi");
  const [result, setResult] = useState<Result>({ state: "idle" });

  async function translate() {
    setResult({ state: "busy" });
    try {
      const text = await translateLetter(letter, language, generate);
      setResult({ state: "done", text, language });
    } catch (error) {
      // Only our own errors carry user-facing text; anything else stays in the console.
      if (!(error instanceof TranslationError)) console.error(error);
      setResult({
        state: "error",
        message: error instanceof TranslationError ? error.message : "Translation failed.",
      });
    }
  }

  return (
    <section aria-labelledby="translate-heading" className="no-print flex flex-col gap-3">
      <h2 id="translate-heading" className="text-xl font-semibold">
        Translate with Google Gemini
      </h2>
      <p id={noticeId} className="text-sm text-zinc-700 dark:text-zinc-300">
        Optional. Pressing the button sends the letter text above to Google. Nothing else is sent.
        Check the translation before you use it.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={languageId} className="text-sm font-medium">
            Language
          </label>
          <select
            id={languageId}
            value={language}
            onChange={(e) => setLanguage(e.target.value as LetterLanguage)}
            className={INPUT_CLASS}
          >
            {LETTER_LANGUAGES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className={SECONDARY_BUTTON}
          aria-describedby={noticeId}
          disabled={result.state === "busy"}
          onClick={translate}
        >
          <Languages aria-hidden="true" className="h-4 w-4" />
          Translate letter
        </button>
      </div>
      <p role="status" aria-live="polite" className="text-sm font-medium">
        {result.state === "busy" && "Translating…"}
        {result.state === "done" && `${result.language} translation ready. All figures checked.`}
        {result.state === "error" && result.message}
      </p>
      {result.state === "done" && (
        <pre
          lang={LANGUAGE_CODES[result.language]}
          aria-label="Translated letter"
          className="overflow-x-auto rounded-xl border border-zinc-200 bg-white p-6 font-sans text-sm leading-6 whitespace-pre-wrap text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        >
          {result.text}
        </pre>
      )}
    </section>
  );
}
