import { acceptanceDateFor, creditDaysFor, deadlineFor } from "./deadline";
import { makeInvoice } from "./test-utils";

describe("creditDaysFor (MSMED Sec 15)", () => {
  it.each([
    ["no written agreement → 15 days", false, 60, 15],
    ["no agreement ignores agreed days", false, undefined, 15],
    ["agreed 30 days", true, 30, 30],
    ["agreed exactly 45 days", true, 45, 45],
    ["agreed 60 days is capped at 45", true, 60, 45],
    ["agreement without stated period → 45", true, undefined, 45],
    ["agreed 0 days (cash)", true, 0, 0],
    ["negative agreed days clamp to 0", true, -5, 0],
  ])("%s", (_label, hasWrittenAgreement, agreedCreditDays, expected) => {
    expect(creditDaysFor({ hasWrittenAgreement, agreedCreditDays })).toBe(expected);
  });
});

describe("acceptanceDateFor", () => {
  it("defaults to the invoice date", () => {
    expect(acceptanceDateFor({ invoiceDate: "2025-05-01" })).toBe("2025-05-01");
  });
  it("uses an explicit acceptance date", () => {
    expect(acceptanceDateFor({ invoiceDate: "2025-05-01", acceptanceDate: "2025-05-10" })).toBe(
      "2025-05-10",
    );
  });
});

describe("deadlineFor", () => {
  it("is acceptance + 45 days with a 45-day agreement", () => {
    expect(deadlineFor(makeInvoice())).toBe("2025-06-15");
  });
  it("is acceptance + 15 days without an agreement", () => {
    expect(deadlineFor(makeInvoice({ hasWrittenAgreement: false }))).toBe("2025-05-16");
  });
  it("runs from the acceptance date when given", () => {
    expect(deadlineFor(makeInvoice({ acceptanceDate: "2025-05-10" }))).toBe("2025-06-24");
  });
  it("can cross the financial-year boundary", () => {
    expect(deadlineFor(makeInvoice({ invoiceDate: "2025-03-01" }))).toBe("2025-04-15");
  });
  it("handles leap years", () => {
    expect(
      deadlineFor(makeInvoice({ invoiceDate: "2024-02-14", hasWrittenAgreement: false })),
    ).toBe("2024-02-29");
  });
});
