import { assessAll } from "@/lib/domain/assess";
import { planPayments } from "@/lib/domain/optimizer";
import { buildFyReport } from "@/lib/domain/report";
import { TEST_SETTINGS, makeInvoice } from "@/lib/domain/test-utils";
import { planToCsv, reportToCsv } from "./exports";

const assessments = assessAll(
  [makeInvoice({ invoiceNo: "=EVIL", supplierName: "Alpha", amount: 1000 })],
  TEST_SETTINGS,
);

describe("planToCsv", () => {
  it("exports lines in priority order with formula injection neutralised", () => {
    const csv = planToCsv(planPayments(assessments, 600, TEST_SETTINGS));
    const [header, row] = csv.split("\r\n");
    expect(header).toBe(
      "priority,invoiceNo,supplierName,udyamNo,deadline,outstanding,payNow,taxProtected,interestAvoided",
    );
    expect(row).toMatch(/^1,'=EVIL,Alpha,UDYAM-MH-26-0012345,2025-06-15,1000,600,150,/);
  });
});

describe("reportToCsv", () => {
  it("exports supplier rows and a totals row", () => {
    const csv = reportToCsv(buildFyReport(assessments, "2026-03-31"));
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toMatch(/^Alpha,UDYAM-MH-26-0012345,MICRO,1,1000,0,1000,0,1000,/);
    expect(lines[2]).toMatch(/^TOTAL FY 2025-26,,,1,1000,/);
  });
});
