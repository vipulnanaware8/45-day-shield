import { assessAll, assessInvoice, explainStatus, paidAsOf } from "./assess";
import { TEST_SETTINGS, makeInvoice, seededRandom } from "./test-utils";
import type { Invoice, Settings, Status } from "./types";

const at = (asOf: string): Settings => ({ ...TEST_SETTINGS, asOf });

describe("status lifecycle (invoice 2025-05-01, 45 days → deadline 2025-06-15)", () => {
  it.each<[string, Partial<Invoice>, string, Status, number]>([
    ["well before the deadline", {}, "2025-05-10", "OPEN", 36],
    ["7 days before the deadline", {}, "2025-06-08", "DUE_SOON", 7],
    ["8 days before the deadline", {}, "2025-06-07", "OPEN", 8],
    ["on the deadline (day 45)", {}, "2025-06-15", "DUE_SOON", 0],
    ["the day after (day 46)", {}, "2025-06-16", "OVERDUE", -1],
    [
      "paid on day 45",
      { paidAmount: 100_000, paidDate: "2025-06-15" },
      "2025-06-30",
      "PAID_ON_TIME",
      -15,
    ],
    [
      "paid on day 46",
      { paidAmount: 100_000, paidDate: "2025-06-16" },
      "2025-06-30",
      "PAID_LATE",
      -15,
    ],
    ["Medium supplier, overdue", { msmeCategory: "MEDIUM" }, "2025-07-30", "NOT_APPLICABLE", -45],
  ])("%s", (_label, overrides, asOf, status, daysRemaining) => {
    const a = assessInvoice(makeInvoice(overrides), at(asOf));
    expect(a.status).toBe(status);
    expect(a.daysRemaining).toBe(daysRemaining);
  });
});

describe("tax and interest", () => {
  it("overdue in an open FY → recoverable tax at risk and interest", () => {
    const a = assessInvoice(makeInvoice(), at("2025-07-15"));
    expect(a.status).toBe("OVERDUE");
    expect(a.recoverableAmount).toBe(100_000);
    expect(a.taxAtRisk).toBe(25_000);
    expect(a.disallowedAmount).toBe(0);
    expect(a.taxLost).toBe(0);
    expect(a.interestAccrued).toBeGreaterThan(0);
  });

  it("paid on time → no interest, no exposure", () => {
    const a = assessInvoice(
      makeInvoice({ paidAmount: 100_000, paidDate: "2025-06-01" }),
      at("2025-07-15"),
    );
    expect(a.interestAccrued).toBe(0);
    expect(a.taxAtRisk + a.taxLost).toBe(0);
  });

  it("paid late but within the same FY → deductible, interest payable", () => {
    const a = assessInvoice(
      makeInvoice({ paidAmount: 100_000, paidDate: "2025-07-15" }),
      at("2025-08-01"),
    );
    expect(a.status).toBe("PAID_LATE");
    expect(a.disallowedAmount).toBe(0);
    expect(a.interestAccrued).toBeGreaterThan(0);
  });

  it("paid late after FY-end → disallowed for the expense year", () => {
    const inv = makeInvoice({
      invoiceDate: "2025-03-01",
      hasWrittenAgreement: false, // deadline 2025-03-16
      paidAmount: 100_000,
      paidDate: "2025-04-10",
    });
    const a = assessInvoice(inv, at("2025-05-01"));
    expect(a.status).toBe("PAID_LATE");
    expect(a.disallowedAmount).toBe(100_000);
    expect(a.taxLost).toBe(25_000);
  });

  it("paid after FY-end but within the 45-day limit → fully deductible", () => {
    const inv = makeInvoice({
      invoiceDate: "2025-03-01",
      paidAmount: 100_000,
      paidDate: "2025-04-10",
    });
    const a = assessInvoice(inv, at("2025-05-01"));
    expect(a.deadline).toBe("2025-04-15");
    expect(a.status).toBe("PAID_ON_TIME");
    expect(a.disallowedAmount).toBe(0);
  });

  it("unpaid, overdue before FY-end → recoverable until 31 March", () => {
    const a = assessInvoice(makeInvoice({ invoiceDate: "2025-02-01" }), at("2025-03-25"));
    expect(a.deadline).toBe("2025-03-18");
    expect(a.recoverableAmount).toBe(100_000);
    expect(a.disallowedAmount).toBe(0);
  });

  it("unpaid, overdue after FY-end → deduction locked as lost", () => {
    const a = assessInvoice(makeInvoice({ invoiceDate: "2025-02-01" }), at("2025-04-05"));
    expect(a.disallowedAmount).toBe(100_000);
    expect(a.recoverableAmount).toBe(0);
    expect(a.taxLost).toBe(25_000);
  });

  it("unpaid at FY-end with deadline in the next FY is not yet at risk", () => {
    const a = assessInvoice(makeInvoice({ invoiceDate: "2025-03-01" }), at("2025-04-05"));
    expect(a.status).toBe("OPEN");
    expect(a.taxAtRisk + a.taxLost).toBe(0);
  });

  it("partial payment reduces the outstanding exposure", () => {
    const inv = makeInvoice({ paidAmount: 40_000, paidDate: "2025-06-01" });
    const a = assessInvoice(inv, at("2025-06-20"));
    expect(a.status).toBe("OVERDUE");
    expect(a.paidAsOf).toBe(40_000);
    expect(a.outstanding).toBe(60_000);
    expect(a.taxAtRisk).toBe(15_000);
  });

  it("not covered → never any tax or interest exposure", () => {
    const a = assessInvoice(makeInvoice({ enterpriseType: "TRADER" }), at("2026-06-01"));
    expect(a.status).toBe("NOT_APPLICABLE");
    expect(a.interestAccrued + a.taxAtRisk + a.taxLost).toBe(0);
    expect(a.outstanding).toBe(100_000);
  });
});

describe("paidAsOf", () => {
  it("ignores payments dated after asOf (time travel)", () => {
    expect(
      paidAsOf(makeInvoice({ paidAmount: 100_000, paidDate: "2025-07-10" }), "2025-06-20"),
    ).toBe(0);
  });
  it("ignores an amount without a payment date", () => {
    expect(paidAsOf(makeInvoice({ paidAmount: 100_000 }), "2025-06-20")).toBe(0);
  });
  it("clamps overpayment to the invoice amount", () => {
    expect(
      paidAsOf(makeInvoice({ paidAmount: 150_000, paidDate: "2025-05-10" }), "2025-06-20"),
    ).toBe(100_000);
  });
  it("clamps negative amounts to zero", () => {
    expect(paidAsOf(makeInvoice({ paidAmount: -1, paidDate: "2025-05-10" }), "2025-06-20")).toBe(0);
  });
});

describe("explainStatus", () => {
  it.each<[Partial<Invoice>, string, RegExp]>([
    [{ msmeCategory: "NONE" }, "2025-06-20", /does not apply/],
    [{ paidAmount: 100_000, paidDate: "2025-06-01" }, "2025-06-20", /Fully deductible/],
    [{ paidAmount: 100_000, paidDate: "2025-06-18" }, "2025-06-20", /still deductible/],
    [
      {
        invoiceDate: "2025-03-01",
        hasWrittenAgreement: false,
        paidAmount: 100_000,
        paidDate: "2025-04-10",
      },
      "2025-05-01",
      /year of payment/,
    ],
    [{}, "2025-06-20", /Pay by 31 Mar 2026 to keep/],
    [{ invoiceDate: "2025-02-01" }, "2025-04-05", /deduction is lost/],
    [{}, "2025-06-10", /Deadline in 5 days. Pay by 15 Jun 2025/],
    [{}, "2025-05-10", /Pay by 15 Jun 2025.$/],
  ])("explains %j as of %s", (overrides, asOf, pattern) => {
    expect(explainStatus(assessInvoice(makeInvoice(overrides), at(asOf)))).toMatch(pattern);
  });
});

describe("assessAll performance", () => {
  it("assesses 10,000 invoices in under 200 ms", () => {
    const rand = seededRandom(42);
    const invoices = Array.from({ length: 10_000 }, (_, i) =>
      makeInvoice({
        invoiceDate: `2025-${String(1 + Math.floor(rand() * 12)).padStart(2, "0")}-${String(1 + Math.floor(rand() * 28)).padStart(2, "0")}`,
        amount: Math.round(rand() * 1_000_000) + 1,
        msmeCategory: i % 4 === 0 ? "MEDIUM" : "SMALL",
      }),
    );
    assessAll(invoices.slice(0, 500), TEST_SETTINGS); // warm up the JIT
    // Best of three runs filters out GC pauses and coverage-instrumentation noise.
    let best = Number.POSITIVE_INFINITY;
    let result: ReturnType<typeof assessAll> = [];
    for (let run = 0; run < 3; run += 1) {
      const start = performance.now();
      result = assessAll(invoices, TEST_SETTINGS);
      best = Math.min(best, performance.now() - start);
    }
    expect(result).toHaveLength(10_000);
    expect(best).toBeLessThan(200);
  });
});
