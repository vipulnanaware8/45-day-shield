/** ISO calendar date string in the form `yyyy-mm-dd`. */
export type IsoDate = string;

export type MsmeCategory = "MICRO" | "SMALL" | "MEDIUM" | "NONE";

export type EnterpriseType = "MANUFACTURER" | "SERVICE" | "TRADER";

/** One purchase invoice payable to a supplier. */
export interface Invoice {
  id: string;
  invoiceNo: string;
  supplierName: string;
  udyamNo?: string;
  /** Date the supplier obtained Udyam registration, if known. */
  udyamRegisteredOn?: IsoDate;
  msmeCategory: MsmeCategory;
  enterpriseType: EnterpriseType;
  invoiceDate: IsoDate;
  /** Day of acceptance under MSMED Sec 2(b). Defaults to the invoice date. */
  acceptanceDate?: IsoDate;
  hasWrittenAgreement: boolean;
  agreedCreditDays?: number;
  /** Invoice value in INR. */
  amount: number;
  /** Amount paid so far in INR. */
  paidAmount: number;
  /** Date of the (latest) payment. */
  paidDate?: IsoDate;
}

export interface Settings {
  /** Effective marginal tax rate as a fraction, e.g. 0.25168. */
  taxRate: number;
  /** RBI bank rate as a fraction, e.g. 0.0625. */
  bankRate: number;
  dueSoonDays: number;
  /** The date the analysis is run "as of". */
  asOf: IsoDate;
}

export type CoverageReason =
  | "COVERED"
  | "NOT_MSME"
  | "MEDIUM_ENTERPRISE"
  | "TRADER"
  | "INVALID_UDYAM"
  | "REGISTERED_AFTER_INVOICE";

export type Status =
  "PAID_ON_TIME" | "PAID_LATE" | "OVERDUE" | "DUE_SOON" | "OPEN" | "NOT_APPLICABLE";

/** Derived compliance view of one invoice. Never stored; always recomputed. */
export interface Assessment {
  invoice: Invoice;
  covered: boolean;
  reason: CoverageReason;
  acceptanceDate: IsoDate;
  creditDays: number;
  deadline: IsoDate;
  /** End of the financial year in which the expense was incurred. */
  expenseFyEnd: IsoDate;
  status: Status;
  /** Days from `asOf` to the deadline; negative when overdue. */
  daysRemaining: number;
  /** Amount paid on or before `asOf`. */
  paidAsOf: number;
  outstanding: number;
  /** Sec 16 interest accrued up to `asOf` (not tax-deductible). */
  interestAccrued: number;
  /** Amount whose deduction is already lost for the expense year. */
  disallowedAmount: number;
  /** Overdue amount that can still be saved by paying before the expense FY ends. */
  recoverableAmount: number;
  /** `disallowedAmount × taxRate`. */
  taxLost: number;
  /** `recoverableAmount × taxRate`. */
  taxAtRisk: number;
}

export interface Kpis {
  invoiceCount: number;
  coveredCount: number;
  msePayables: number;
  overdueAmount: number;
  overdueCount: number;
  dueSoonAmount: number;
  dueSoonCount: number;
  /** Overdue amount still payable before the expense FY closes (saves `taxAtRisk`). */
  recoverableAmount: number;
  taxAtRisk: number;
  taxLost: number;
  interestAccrued: number;
  /** Share of settled or overdue covered invoices that were paid on time (0–1), or null. */
  complianceScore: number | null;
}
