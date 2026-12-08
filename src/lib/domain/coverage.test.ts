import { COVERAGE_EXPLANATION, checkCoverage, isValidUdyam, normalizeUdyam } from "./coverage";
import { makeInvoice } from "./test-utils";
import type { CoverageReason, Invoice } from "./types";

describe("Udyam number validation", () => {
  it.each([
    ["UDYAM-MH-26-0012345", true],
    ["udyam-mh-26-0012345", true],
    [" UDYAM-MH-26-0012345 ", true],
    ["UDYAM-MH-26-001234", false],
    ["UDYAM-M1-26-0012345", false],
    ["UAM-MH-26-0012345", false],
    ["", false],
  ])("%j → %s", (input, expected) => {
    expect(isValidUdyam(input)).toBe(expected);
  });
  it("treats a missing number as invalid", () => {
    expect(isValidUdyam(undefined)).toBe(false);
  });
  it("normalises spacing and case", () => {
    expect(normalizeUdyam(" udyam-mh-26-0012345 ")).toBe("UDYAM-MH-26-0012345");
  });
});

describe("checkCoverage (Section 43B(h) applicability)", () => {
  const cases: Array<[string, Partial<Invoice>, boolean, CoverageReason]> = [
    ["Micro manufacturer", {}, true, "COVERED"],
    [
      "Small service provider",
      { msmeCategory: "SMALL", enterpriseType: "SERVICE" },
      true,
      "COVERED",
    ],
    ["Medium enterprise", { msmeCategory: "MEDIUM" }, false, "MEDIUM_ENTERPRISE"],
    ["non-MSME", { msmeCategory: "NONE" }, false, "NOT_MSME"],
    ["Micro trader", { enterpriseType: "TRADER" }, false, "TRADER"],
    ["missing Udyam number", { udyamNo: undefined }, false, "INVALID_UDYAM"],
    ["malformed Udyam number", { udyamNo: "UDYAM-123" }, false, "INVALID_UDYAM"],
    [
      "registered after the invoice",
      { udyamRegisteredOn: "2025-05-02" },
      false,
      "REGISTERED_AFTER_INVOICE",
    ],
    ["registered on the invoice date", { udyamRegisteredOn: "2025-05-01" }, true, "COVERED"],
  ];

  it.each(cases)("%s", (_label, overrides, covered, reason) => {
    expect(checkCoverage(makeInvoice(overrides))).toEqual({ covered, reason });
  });

  it("has an explanation for every reason", () => {
    for (const [, , , reason] of cases) {
      expect(COVERAGE_EXPLANATION[reason].length).toBeGreaterThan(10);
    }
  });
});
