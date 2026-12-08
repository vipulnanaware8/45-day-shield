"use client";

import { FileUp } from "lucide-react";
import { useId, useState, type DragEvent } from "react";
import type { Invoice } from "@/lib/domain/types";
import { type CsvParseResult, parseInvoiceCsv, validateCsvFile } from "@/lib/services/csv";
import { TallyImportError, isTallyXml, tallyXmlToCsv } from "@/lib/services/tally";
import { ImportErrors } from "./import-errors";

export type ImportMode = "replace" | "append";

interface FileImportProps {
  onImport: (invoices: Invoice[], mode: ImportMode) => void;
  /** Disables the control until the app is interactive. */
  disabled?: boolean;
}

export function FileImport({ onImport, disabled = false }: FileImportProps) {
  const inputId = useId();
  const hintId = useId();
  const [mode, setMode] = useState<ImportMode>("replace");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [result, setResult] = useState<CsvParseResult | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setResult(null);
    const problem = validateCsvFile(file);
    setFileError(problem);
    if (problem) return;
    setBusy(true);
    try {
      const raw = await file.text();
      const parsed = parseInvoiceCsv(isTallyXml(file.name) ? tallyXmlToCsv(raw) : raw);
      setResult(parsed);
      if (parsed.invoices.length > 0) onImport(parsed.invoices, mode);
    } catch (error) {
      setFileError(
        error instanceof TallyImportError
          ? error.message
          : "Could not read the file. Is it a valid UTF-8 CSV?",
      );
    } finally {
      setBusy(false);
    }
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-wrap gap-4 text-sm">
        <legend className="mb-1 font-medium">When importing</legend>
        {(
          [
            ["replace", "Replace current invoices"],
            ["append", "Add to current invoices"],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className="flex items-center gap-2">
            <input
              type="radio"
              name="import-mode"
              value={value}
              checked={mode === value}
              onChange={() => setMode(value)}
              className="h-4 w-4 accent-emerald-700"
            />
            {label}
          </label>
        ))}
      </fieldset>

      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors focus-within:ring-2 focus-within:ring-emerald-600 focus-within:ring-offset-2 ${
          dragging
            ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950"
            : "border-zinc-300 hover:border-emerald-600 dark:border-zinc-700"
        }`}
      >
        <FileUp aria-hidden="true" className="h-8 w-8 text-emerald-700 dark:text-emerald-400" />
        <span className="font-semibold">Choose a CSV file or drag it here</span>
        <span id={hintId} className="text-sm text-zinc-600 dark:text-zinc-400">
          Up to 5 MB and 10,000 rows. Data stays in your browser.
        </span>
        <input
          id={inputId}
          type="file"
          accept=".csv,text/csv,.xml,text/xml,application/xml"
          aria-describedby={hintId}
          className="sr-only"
          disabled={busy || disabled}
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>

      <div role="status" aria-live="polite" className="text-sm">
        {busy && "Reading file…"}
        {fileError && <p className="font-medium text-red-700 dark:text-red-400">{fileError}</p>}
        {result && (
          <p className="font-medium">
            Imported {result.invoices.length} of {result.totalRows} row
            {result.totalRows === 1 ? "" : "s"}
            {result.errors.length > 0 ? ` — ${result.errors.length} problem(s) found.` : "."}
          </p>
        )}
      </div>

      {result && <ImportErrors errors={result.errors} />}
    </div>
  );
}
