import { makeInvoice } from "@/lib/domain/test-utils";
import { toValues, validateInvoice } from "./invoice-form-model";

describe("invoice form model", () => {
  it("round-trips an existing invoice", () => {
    const inv = makeInvoice({ paidAmount: 0 });
    const result = validateInvoice(toValues(inv), inv.id);
    expect(result).toEqual({
      ok: true,
      invoice: expect.objectContaining({ id: inv.id, amount: inv.amount }),
    });
  });

  it("starts a new invoice with safe defaults", () => {
    expect(toValues()).toMatchObject({
      msmeCategory: "MICRO",
      hasWrittenAgreement: true,
      agreedCreditDays: "45",
    });
  });

  it("reports one error per invalid field", () => {
    const result = validateInvoice({ ...toValues(), amount: "-5" }, "x");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.invoiceNo).toBeTruthy();
      expect(result.errors.amount).toBeTruthy();
    }
  });

  it("ignores agreed days without a written agreement and strips formula prefixes", () => {
    const inv = makeInvoice();
    const result = validateInvoice(
      {
        ...toValues(inv),
        hasWrittenAgreement: false,
        agreedCreditDays: "999",
        supplierName: "=HYPERLINK()",
      },
      inv.id,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.invoice.agreedCreditDays ?? null).toBeNull();
      expect(result.invoice.supplierName.startsWith("=")).toBe(false);
    }
  });
});
