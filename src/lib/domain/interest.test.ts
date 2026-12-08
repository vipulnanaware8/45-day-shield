import { section16Interest } from "./interest";

/** Independent re-statement of the Sec 16 formula for cross-checking. */
function expected(principal: number, days: number, bankRate: number): number {
  return principal * ((1 + (3 * bankRate) / 12) ** ((days * 12) / 365) - 1);
}

describe("section16Interest", () => {
  it("is zero on or before the deadline", () => {
    expect(section16Interest(100_000, "2025-06-15", "2025-06-15", 0.06)).toBe(0);
    expect(section16Interest(100_000, "2025-06-15", "2025-06-01", 0.06)).toBe(0);
  });

  it("is zero for a non-positive principal or rate", () => {
    expect(section16Interest(0, "2025-06-15", "2025-08-15", 0.06)).toBe(0);
    expect(section16Interest(-5, "2025-06-15", "2025-08-15", 0.06)).toBe(0);
    expect(section16Interest(100_000, "2025-06-15", "2025-08-15", 0)).toBe(0);
  });

  it("matches the compound-monthly formula at 3× bank rate", () => {
    const value = section16Interest(100_000, "2025-06-15", "2025-08-14", 0.055);
    expect(value).toBeCloseTo(expected(100_000, 60, 0.055), 1);
    expect(value).toBeGreaterThan(2_700);
    expect(value).toBeLessThan(2_760);
  });

  it("compounds: one year costs more than simple interest at 3× bank rate", () => {
    const value = section16Interest(100_000, "2025-01-01", "2026-01-01", 0.06);
    expect(value).toBeGreaterThan(18_000);
    expect(value).toBeCloseTo(expected(100_000, 365, 0.06), 1);
  });

  it("grows with time", () => {
    const shorter = section16Interest(100_000, "2025-06-15", "2025-07-15", 0.06);
    const longer = section16Interest(100_000, "2025-06-15", "2025-09-15", 0.06);
    expect(longer).toBeGreaterThan(shorter);
  });
});
