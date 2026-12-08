import {
  addDays,
  diffDays,
  fyEndFor,
  formatDate,
  fyLabel,
  isValidIsoDate,
  maxDate,
  minDate,
  normalizeDate,
  parseIsoDate,
  toIsoDate,
  todayIso,
} from "./dates";

describe("isValidIsoDate", () => {
  it.each([
    ["2025-01-31", true],
    ["2024-02-29", true],
    ["2025-02-29", false],
    ["2025-13-01", false],
    ["2025-04-31", false],
    ["25-01-01", false],
    ["2025/01/01", false],
    ["", false],
  ])("%s → %s", (input, expected) => {
    expect(isValidIsoDate(input)).toBe(expected);
  });
});

describe("parseIsoDate / toIsoDate", () => {
  it("round-trips a date", () => {
    expect(toIsoDate(parseIsoDate("2025-03-31"))).toBe("2025-03-31");
  });
  it("throws on invalid dates", () => {
    expect(() => parseIsoDate("2025-02-30")).toThrow(RangeError);
    expect(() => parseIsoDate("not-a-date")).toThrow(RangeError);
  });
});

describe("normalizeDate", () => {
  it.each([
    ["2025-05-01", "2025-05-01"],
    [" 2025-05-01 ", "2025-05-01"],
    ["01-05-2025", "2025-05-01"],
    ["1/5/2025", "2025-05-01"],
    ["31.03.2025", "2025-03-31"],
    ["31/02/2025", null],
    ["2025-5-1", null],
    ["yesterday", null],
  ])("%j → %j", (input, expected) => {
    expect(normalizeDate(input)).toBe(expected);
  });
});

describe("addDays / diffDays", () => {
  it("adds across month and year boundaries", () => {
    expect(addDays("2025-01-31", 1)).toBe("2025-02-01");
    expect(addDays("2025-12-31", 1)).toBe("2026-01-01");
    expect(addDays("2025-05-01", 45)).toBe("2025-06-15");
  });
  it("handles leap years", () => {
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2025-02-28", 1)).toBe("2025-03-01");
  });
  it("supports negative offsets", () => {
    expect(addDays("2025-03-01", -1)).toBe("2025-02-28");
  });
  it("diffs in whole days, signed", () => {
    expect(diffDays("2025-05-01", "2025-06-15")).toBe(45);
    expect(diffDays("2025-06-15", "2025-05-01")).toBe(-45);
    expect(diffDays("2025-06-15", "2025-06-15")).toBe(0);
  });
});

describe("financial year helpers", () => {
  it.each([
    ["2025-03-31", "2025-03-31", "FY 2024-25"],
    ["2025-04-01", "2026-03-31", "FY 2025-26"],
    ["2025-12-31", "2026-03-31", "FY 2025-26"],
    ["2026-01-15", "2026-03-31", "FY 2025-26"],
    ["2099-05-01", "2100-03-31", "FY 2099-00"],
  ])("%s ends on %s (%s)", (date, fyEnd, label) => {
    expect(fyEndFor(date)).toBe(fyEnd);
    expect(fyLabel(date)).toBe(label);
  });
});

describe("misc", () => {
  it("formats dates for display", () => {
    expect(formatDate("2025-06-15")).toBe("15 Jun 2025");
  });
  it("todayIso uses local calendar components", () => {
    expect(todayIso(new Date(2025, 0, 5, 23, 59))).toBe("2025-01-05");
  });
  it("todayIso defaults to now", () => {
    expect(isValidIsoDate(todayIso())).toBe(true);
  });
  it("maxDate / minDate", () => {
    expect(maxDate("2025-01-01", "2025-02-01")).toBe("2025-02-01");
    expect(maxDate("2025-03-01", "2025-02-01")).toBe("2025-03-01");
    expect(minDate("2025-01-01", "2025-02-01")).toBe("2025-01-01");
    expect(minDate("2025-03-01", "2025-02-01")).toBe("2025-02-01");
  });
});
