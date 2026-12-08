import { parseSettingsInput, toPercent } from "./settings-model";

const valid = { taxRate: "25.168", bankRate: "5.5", dueSoonDays: "7", asOf: "2025-06-20" };

describe("settings model", () => {
  it("converts fractions to percentages without float noise", () => {
    expect(toPercent(0.25168)).toBe("25.168");
    expect(toPercent(0.055)).toBe("5.5");
  });

  it("parses valid input into fractional rates", () => {
    expect(parseSettingsInput(valid)).toEqual({
      ok: true,
      settings: expect.objectContaining({ taxRate: 0.25168, bankRate: 0.055, dueSoonDays: 7 }),
    });
  });

  it("reports readable errors for blank or impossible values", () => {
    const result = parseSettingsInput({ ...valid, taxRate: "", bankRate: "500", asOf: "nope" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(["asOf", "bankRate", "taxRate"]);
      expect(result.errors.taxRate).not.toMatch(/Invalid input/);
    }
  });
});
