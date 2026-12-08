import { formatInr, formatInrCompact, formatPercent, roundMoney } from "./money";

describe("roundMoney", () => {
  it("removes floating-point drift", () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(-2.345)).toBe(-2.34);
  });
});

describe("formatting", () => {
  it("uses Indian digit grouping", () => {
    expect(formatInr(123456)).toBe("₹1,23,456");
    expect(formatInr(12345678)).toBe("₹1,23,45,678");
  });
  it("formats compact lakh/crore values", () => {
    expect(formatInrCompact(150000)).toMatch(/₹1\.5\s?L/);
    expect(formatInrCompact(25_000_000)).toMatch(/₹2\.5\s?Cr/);
  });
  it("formats percentages", () => {
    expect(formatPercent(0.25168)).toBe("25.2%");
    expect(formatPercent(0.165, 2)).toBe("16.50%");
  });
});
