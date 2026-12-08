import { UDYAM_REGEX } from "./constants";
import type { CoverageReason, Invoice } from "./types";

export interface CoverageResult {
  covered: boolean;
  reason: CoverageReason;
}

/** Normalises a Udyam number typed with spaces or lower-case letters. */
export function normalizeUdyam(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function isValidUdyam(value: string | undefined): boolean {
  return value !== undefined && UDYAM_REGEX.test(normalizeUdyam(value));
}

/**
 * Decides whether Section 43B(h) applies to an invoice.
 *
 * Covered only when the supplier is a **Micro or Small** enterprise (Medium is excluded),
 * is a **manufacturer or service provider** (traders are excluded per the MSME
 * Office Memorandum of 2 July 2021), holds a **valid Udyam registration**, and was
 * registered **on or before the invoice date**.
 */
export function checkCoverage(invoice: Invoice): CoverageResult {
  if (invoice.msmeCategory === "NONE") return { covered: false, reason: "NOT_MSME" };
  if (invoice.msmeCategory === "MEDIUM") return { covered: false, reason: "MEDIUM_ENTERPRISE" };
  if (invoice.enterpriseType === "TRADER") return { covered: false, reason: "TRADER" };
  if (!isValidUdyam(invoice.udyamNo)) return { covered: false, reason: "INVALID_UDYAM" };
  if (invoice.udyamRegisteredOn && invoice.udyamRegisteredOn > invoice.invoiceDate) {
    return { covered: false, reason: "REGISTERED_AFTER_INVOICE" };
  }
  return { covered: true, reason: "COVERED" };
}

/** Human-readable explanation for each coverage reason. */
export const COVERAGE_EXPLANATION: Record<CoverageReason, string> = {
  COVERED:
    "Supplier is a registered Micro/Small manufacturer or service provider — the late-payment disallowance applies.",
  NOT_MSME: "Supplier is not an MSME, so the late-payment disallowance does not apply.",
  MEDIUM_ENTERPRISE:
    "Medium enterprises are outside the disallowance; only Micro and Small are covered.",
  TRADER: "Traders are excluded from the MSMED Act's delayed-payment protection.",
  INVALID_UDYAM: "No valid Udyam registration number (format UDYAM-XX-00-0000000).",
  REGISTERED_AFTER_INVOICE: "Supplier registered on Udyam after the invoice date.",
};
