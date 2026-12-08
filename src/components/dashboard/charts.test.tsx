import { render, screen } from "@testing-library/react";
import { TaxBySupplierChart, compactLabel, moneyTooltip, shorten, weekRangeLabel } from "./charts";

describe("chart formatters", () => {
  it("shortens long names with an ellipsis", () => {
    expect(shorten("Short")).toBe("Short");
    expect(shorten("A very long supplier name indeed", 10)).toBe("A very lo…");
  });

  it("labels deadline buckets", () => {
    expect(weekRangeLabel(undefined)).toBe("");
    expect(weekRangeLabel({ label: "Overdue", start: "", end: "", amount: 1, count: 1 })).toBe(
      "Already overdue",
    );
    expect(
      weekRangeLabel({
        label: "Wk 1",
        start: "2025-06-01",
        end: "2025-06-07",
        amount: 1,
        count: 1,
      }),
    ).toMatch(/2025.*–.*2025/);
  });

  it("formats tooltip and bar labels in rupees", () => {
    expect(moneyTooltip("Amount due")(150000)).toEqual([
      expect.stringContaining("1,50,000"),
      "Amount due",
    ]);
    expect(compactLabel(2_500_000)).toMatch(/L/);
  });
});

describe("TaxBySupplierChart", () => {
  it("offers a table alternative listing only suppliers with tax at stake", () => {
    render(
      <TaxBySupplierChart
        rows={[
          { supplierName: "Has risk", taxAtRisk: 1000, taxLost: 500 } as never,
          { supplierName: "No risk", taxAtRisk: 0, taxLost: 0 } as never,
        ]}
      />,
    );
    expect(screen.getByText("Has risk")).toBeInTheDocument();
    expect(screen.queryByText("No risk")).not.toBeInTheDocument();
  });
});
