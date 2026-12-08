import { assessAll } from "@/lib/domain/assess";
import { TEST_SETTINGS, makeInvoice } from "@/lib/domain/test-utils";
import { outstandingByParty } from "./parties";

describe("outstandingByParty", () => {
  it("totals covered unpaid invoices per party, largest first", () => {
    const assessments = assessAll(
      [
        makeInvoice({ supplierName: "A", amount: 100 }),
        makeInvoice({ supplierName: "B", amount: 300 }),
        makeInvoice({ supplierName: "A", amount: 250 }),
        makeInvoice({ supplierName: "C", amount: 999, msmeCategory: "MEDIUM" }),
        makeInvoice({ supplierName: "D", amount: 50, paidAmount: 50, paidDate: "2025-05-10" }),
      ],
      TEST_SETTINGS,
    );
    expect(outstandingByParty(assessments)).toEqual([
      ["A", 350],
      ["B", 300],
    ]);
  });

  it("is empty when nothing is outstanding", () => {
    expect(outstandingByParty([])).toEqual([]);
  });
});
