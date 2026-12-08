"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/components/store-provider";
import { EmptyState, LoadingState } from "@/components/ui/page-states";
import { parseRupees } from "@/lib/domain/money";
import { oldestFirstPlan, planPayments } from "@/lib/domain/optimizer";
import { PlanComparison } from "./plan-comparison";
import { PlanExplainer } from "./plan-explainer";
import { PlanInputs } from "./plan-inputs";
import { PlanTable } from "./plan-table";

const DEFAULT_BUDGET = "5,00,000";
const DEFAULT_HORIZON = 30;

/** Pay-First Plan page: inputs, optimised vs baseline comparison, and the payment list. */
export function PlanView() {
  const { data, ready, assessments } = useStore();
  const [budgetText, setBudgetText] = useState(DEFAULT_BUDGET);
  const [horizon, setHorizon] = useState<number>(DEFAULT_HORIZON);
  const budget = parseRupees(budgetText);
  const { settings } = data;

  const plans = useMemo(
    () =>
      budget === null
        ? null
        : {
            smart: planPayments(assessments, budget, settings, horizon),
            baseline: oldestFirstPlan(assessments, budget, settings, horizon),
          },
    [assessments, budget, settings, horizon],
  );

  if (!ready) return <LoadingState />;
  if (data.invoices.length === 0) {
    return (
      <EmptyState title="No invoices to plan">
        <p>Load sample data or import invoices to build a Pay-First Plan.</p>
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <PlanInputs
        budgetText={budgetText}
        budgetValid={budget !== null}
        horizon={horizon}
        onBudgetChange={setBudgetText}
        onHorizonChange={setHorizon}
      />
      {plans && (
        <>
          <PlanComparison smart={plans.smart} baseline={plans.baseline} />
          <PlanTable plan={plans.smart} />
          <PlanExplainer bankRate={settings.bankRate} />
        </>
      )}
    </div>
  );
}
