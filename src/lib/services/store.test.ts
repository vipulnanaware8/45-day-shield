import { MAX_INVOICE_ROWS } from "@/lib/domain/constants";
import { makeInvoice } from "@/lib/domain/test-utils";
import { emptyData, reducer } from "./store";

const start = () => ({ ...emptyData("2025-06-20"), invoices: [makeInvoice({ id: "a" })] });

describe("reducer", () => {
  it("imports in append and replace modes", () => {
    const b = makeInvoice({ id: "b" });
    expect(
      reducer(start(), { type: "importInvoices", invoices: [b], mode: "append" }).invoices.map(
        (i) => i.id,
      ),
    ).toEqual(["a", "b"]);
    expect(
      reducer(start(), { type: "importInvoices", invoices: [b], mode: "replace" }).invoices.map(
        (i) => i.id,
      ),
    ).toEqual(["b"]);
  });

  it("caps imported rows", () => {
    const many = Array.from({ length: MAX_INVOICE_ROWS + 5 }, (_, i) =>
      makeInvoice({ id: `m${i}` }),
    );
    expect(
      reducer(start(), { type: "importInvoices", invoices: many, mode: "append" }).invoices,
    ).toHaveLength(MAX_INVOICE_ROWS);
  });

  it("upserts: updates existing, adds new, refuses beyond the cap", () => {
    const updated = reducer(start(), {
      type: "upsertInvoice",
      invoice: makeInvoice({ id: "a", amount: 1 }),
    });
    expect(updated.invoices).toHaveLength(1);
    expect(updated.invoices[0]!.amount).toBe(1);

    const added = reducer(start(), { type: "upsertInvoice", invoice: makeInvoice({ id: "z" }) });
    expect(added.invoices).toHaveLength(2);

    const full = {
      ...start(),
      invoices: Array.from({ length: MAX_INVOICE_ROWS }, (_, i) => makeInvoice({ id: `f${i}` })),
    };
    expect(reducer(full, { type: "upsertInvoice", invoice: makeInvoice({ id: "new" }) })).toBe(
      full,
    );
  });

  it("deletes invoices", () => {
    expect(reducer(start(), { type: "deleteInvoice", id: "a" }).invoices).toEqual([]);
  });

  it("updates settings partially", () => {
    const s = reducer(start(), { type: "updateSettings", settings: { taxRate: 0.3 } }).settings;
    expect(s.taxRate).toBe(0.3);
    expect(s.asOf).toBe("2025-06-20");
  });

  it("manages cash inputs", () => {
    let s = reducer(start(), { type: "setOpeningBalance", amount: 9 });
    expect(s.openingBalance).toBe(9);
    s = reducer(s, { type: "addInflow", inflow: { date: "2025-07-10", amount: 2, label: "B" } });
    s = reducer(s, { type: "addInflow", inflow: { date: "2025-07-01", amount: 1, label: "A" } });
    expect(s.inflows.map((i) => i.label)).toEqual(["A", "B"]);
    s = reducer(s, { type: "removeInflow", index: 0 });
    expect(s.inflows.map((i) => i.label)).toEqual(["B"]);
  });

  it("replaces and clears everything", () => {
    const other = emptyData("2030-01-01");
    expect(reducer(start(), { type: "replaceAll", data: other })).toBe(other);
    const cleared = reducer({ ...start(), openingBalance: 5 }, { type: "clearAll" });
    expect(cleared).toEqual(emptyData("2025-06-20"));
  });
});
