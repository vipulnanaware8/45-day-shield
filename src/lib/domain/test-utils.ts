import type { Invoice, Settings } from "./types";

/** Round numbers make expected values easy to verify by hand. */
export const TEST_SETTINGS: Settings = {
  taxRate: 0.25,
  bankRate: 0.06,
  dueSoonDays: 7,
  asOf: "2025-06-20",
};

let sequence = 0;

/** A covered Micro manufacturer invoice dated 2025-05-01 with a 45-day agreement (deadline 2025-06-15). */
export function makeInvoice(overrides: Partial<Invoice> = {}): Invoice {
  sequence += 1;
  return {
    id: `inv-${sequence}`,
    invoiceNo: `INV-${String(sequence).padStart(4, "0")}`,
    supplierName: "Shree Precision Tools",
    udyamNo: "UDYAM-MH-26-0012345",
    msmeCategory: "MICRO",
    enterpriseType: "MANUFACTURER",
    invoiceDate: "2025-05-01",
    hasWrittenAgreement: true,
    agreedCreditDays: 45,
    amount: 100_000,
    paidAmount: 0,
    ...overrides,
  };
}

/** Deterministic pseudo-random generator (mulberry32) for property-style tests. */
export function seededRandom(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4_294_967_296;
  };
}
