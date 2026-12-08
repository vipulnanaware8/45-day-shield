import { useId } from "react";
import { INPUT_CLASS } from "@/components/ui/styles";

export const PLAN_HORIZONS = [14, 30, 60] as const;

interface PlanInputsProps {
  budgetText: string;
  budgetValid: boolean;
  horizon: number;
  onBudgetChange: (text: string) => void;
  onHorizonChange: (days: number) => void;
}

/** Budget and horizon controls for the Pay-First Plan. */
export function PlanInputs({
  budgetText,
  budgetValid,
  horizon,
  onBudgetChange,
  onHorizonChange,
}: PlanInputsProps) {
  const budgetId = useId();
  const hintId = useId();
  const errorId = useId();
  const horizonId = useId();

  return (
    <section aria-labelledby="inputs" className="no-print flex flex-wrap items-end gap-6">
      <h2 id="inputs" className="sr-only">
        Plan inputs
      </h2>
      <div className="flex flex-col gap-1">
        <label htmlFor={budgetId} className="text-sm font-medium">
          Cash available to pay suppliers (₹)
        </label>
        <input
          id={budgetId}
          inputMode="decimal"
          value={budgetText}
          onChange={(e) => onBudgetChange(e.target.value)}
          aria-invalid={budgetValid ? undefined : true}
          aria-describedby={budgetValid ? hintId : `${hintId} ${errorId}`}
          className={`${INPUT_CLASS} w-56 text-lg`}
        />
        <p id={hintId} className="text-xs text-zinc-600 dark:text-zinc-400">
          e.g. 5,00,000. Partial payments are allowed.
        </p>
        {!budgetValid && (
          <p id={errorId} className="text-sm font-medium text-red-700 dark:text-red-400">
            Enter a positive amount in rupees.
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={horizonId} className="text-sm font-medium">
          Planning horizon
        </label>
        <select
          id={horizonId}
          value={horizon}
          onChange={(e) => onHorizonChange(Number(e.target.value))}
          className={INPUT_CLASS}
        >
          {PLAN_HORIZONS.map((h) => (
            <option key={h} value={h}>
              Next {h} days
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}
