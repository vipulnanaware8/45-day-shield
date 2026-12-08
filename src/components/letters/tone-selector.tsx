import type { LetterTone } from "@/lib/domain/letters";

const TONES: ReadonlyArray<[LetterTone, string, string]> = [
  ["POLITE", "Polite reminder", "First follow-up, relationship-friendly"],
  ["FIRM", "Firm reminder", "Asks for payment with interest within 7 days"],
  ["LEGAL", "Legal notice", "Warns of a reference to the MSE Facilitation Council"],
];

const OPTION = "flex cursor-pointer flex-col rounded-lg border px-4 py-2 text-sm";
const FOCUS = "focus-within:ring-2 focus-within:ring-emerald-600";
const SELECTED = "border-emerald-600 bg-emerald-50 dark:bg-emerald-950";
const UNSELECTED = "border-zinc-300 dark:border-zinc-700";

/** Radio group for the escalation level of a reminder letter. */
export function ToneSelector({
  tone,
  onChange,
}: {
  tone: LetterTone;
  onChange: (tone: LetterTone) => void;
}) {
  return (
    <fieldset className="flex flex-wrap gap-3">
      <legend className="mb-2 text-sm font-medium">Tone</legend>
      {TONES.map(([value, label, hint]) => (
        <label
          key={value}
          className={`${OPTION} ${FOCUS} ${tone === value ? SELECTED : UNSELECTED}`}
        >
          <span className="flex items-center gap-2 font-semibold">
            <input
              type="radio"
              name="tone"
              value={value}
              checked={tone === value}
              onChange={() => onChange(value)}
              className="h-4 w-4 accent-emerald-700"
            />
            {label}
          </span>
          <span className="text-xs text-zinc-600 dark:text-zinc-400">{hint}</span>
        </label>
      ))}
    </fieldset>
  );
}
