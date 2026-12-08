import { assessAll } from "@/lib/domain/assess";
import { TEST_SETTINGS, makeInvoice } from "@/lib/domain/test-utils";
import { DEFAULT_QUERY, type SortKey, paginate, queryAssessments, taxAtStake } from "./table";

const rows = assessAll(
  [
    makeInvoice({ invoiceNo: "A-1", supplierName: "Alpha Tools", amount: 300 }), // overdue
    makeInvoice({
      invoiceNo: "B-1",
      supplierName: "Beta Castings",
      amount: 100,
      invoiceDate: "2025-06-01",
    }), // open
    makeInvoice({ invoiceNo: "C-1", supplierName: "Gamma", amount: 200, msmeCategory: "NONE" }),
  ],
  TEST_SETTINGS,
);
const ids = (list: { invoice: { invoiceNo: string } }[]) => list.map((a) => a.invoice.invoiceNo);

describe("queryAssessments", () => {
  it("sorts by tax at stake descending by default", () => {
    expect(ids(queryAssessments(rows, DEFAULT_QUERY))).toEqual(["A-1", "B-1", "C-1"]);
    expect(taxAtStake(rows[0]!)).toBe(75);
  });

  it("filters by status and at-risk", () => {
    expect(ids(queryAssessments(rows, { ...DEFAULT_QUERY, status: "OPEN" }))).toEqual(["B-1"]);
    expect(ids(queryAssessments(rows, { ...DEFAULT_QUERY, status: "AT_RISK" }))).toEqual(["A-1"]);
  });

  it("searches invoice number and supplier, case-insensitively", () => {
    expect(ids(queryAssessments(rows, { ...DEFAULT_QUERY, search: " beta " }))).toEqual(["B-1"]);
    expect(ids(queryAssessments(rows, { ...DEFAULT_QUERY, search: "c-1" }))).toEqual(["C-1"]);
  });

  it.each<[SortKey, string[]]>([
    ["supplier", ["A-1", "B-1", "C-1"]],
    ["invoiceDate", ["A-1", "C-1", "B-1"]],
    ["deadline", ["A-1", "C-1", "B-1"]],
    ["daysRemaining", ["A-1", "C-1", "B-1"]],
    ["outstanding", ["B-1", "C-1", "A-1"]],
    ["interest", ["B-1", "C-1", "A-1"]],
  ])("sorts ascending by %s", (sortKey, expected) => {
    expect(ids(queryAssessments(rows, { ...DEFAULT_QUERY, sortKey, sortDir: "asc" }))).toEqual(
      expected,
    );
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 45 }, (_, i) => i);
  it("returns the requested page", () => {
    expect(paginate(items, 2, 20)).toEqual({
      rows: items.slice(20, 40),
      page: 2,
      pageCount: 3,
    });
  });
  it("clamps out-of-range pages", () => {
    expect(paginate(items, 99, 20).page).toBe(3);
    expect(paginate(items, -1, 20).page).toBe(1);
    expect(paginate([], 1, 20)).toEqual({ rows: [], page: 1, pageCount: 1 });
  });
});
