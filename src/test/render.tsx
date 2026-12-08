import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { StoreProvider } from "@/components/store-provider";
import { todayIso } from "@/lib/domain/dates";
import { buildSampleData } from "@/lib/services/sample-data";
import { saveData } from "@/lib/services/storage";

/** Saves the demo dataset so the next rendered view starts with realistic data. */
export function seedSampleData() {
  const data = buildSampleData(todayIso());
  saveData(data);
  return data;
}

export function renderWithStore(ui: ReactElement) {
  return render(<StoreProvider>{ui}</StoreProvider>);
}
