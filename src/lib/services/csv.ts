import Papa from "papaparse";
import { MAX_INVOICE_ROWS, MAX_UPLOAD_BYTES } from "@/lib/domain/constants";
import { CSV_COLUMNS, REQUIRED_CSV_COLUMNS, csvRowSchema } from "@/lib/domain/schemas";
import type { Invoice } from "@/lib/domain/types";
import { neutralizeFormula, sanitizeText } from "./sanitize";

type CsvColumn = (typeof CSV_COLUMNS)[number];

export interface RowError {
  /** Spreadsheet row number (header is row 1). 0 means a file-level error. */
  row: number;
  field: string;
  message: string;
}

export interface CsvParseResult {
  invoices: Invoice[];
  errors: RowError[];
  totalRows: number;
}

/** Common header spellings from Tally, Zoho, Busy and Excel exports. */
const HEADER_ALIASES: Record<string, CsvColumn> = {
  invoiceno: "invoiceNo",
  invoicenumber: "invoiceNo",
  billno: "invoiceNo",
  billnumber: "invoiceNo",
  voucherno: "invoiceNo",
  suppliername: "supplierName",
  supplier: "supplierName",
  vendor: "supplierName",
  vendorname: "supplierName",
  partyname: "supplierName",
  udyamno: "udyamNo",
  udyamnumber: "udyamNo",
  udyam: "udyamNo",
  udyamregistrationnumber: "udyamNo",
  urn: "udyamNo",
  udyamregisteredon: "udyamRegisteredOn",
  udyamregistrationdate: "udyamRegisteredOn",
  registrationdate: "udyamRegisteredOn",
  msmecategory: "msmeCategory",
  category: "msmeCategory",
  enterprisecategory: "msmeCategory",
  enterprisetype: "enterpriseType",
  type: "enterpriseType",
  activity: "enterpriseType",
  invoicedate: "invoiceDate",
  billdate: "invoiceDate",
  date: "invoiceDate",
  acceptancedate: "acceptanceDate",
  deliverydate: "acceptanceDate",
  grndate: "acceptanceDate",
  haswrittenagreement: "hasWrittenAgreement",
  writtenagreement: "hasWrittenAgreement",
  agreement: "hasWrittenAgreement",
  agreedcreditdays: "agreedCreditDays",
  creditdays: "agreedCreditDays",
  creditperiod: "agreedCreditDays",
  paymentterms: "agreedCreditDays",
  amount: "amount",
  invoiceamount: "amount",
  invoicevalue: "amount",
  billamount: "amount",
  paidamount: "paidAmount",
  amountpaid: "paidAmount",
  paid: "paidAmount",
  paiddate: "paidDate",
  paymentdate: "paidDate",
  dateofpayment: "paidDate",
};

const TEXT_FIELDS: readonly CsvColumn[] = ["invoiceNo", "supplierName"];

/** Maps a raw header like "Invoice No." or "invoice_date" to a canonical column, or "". */
export function canonicalHeader(raw: string): string {
  const key = raw
    .replace(/^﻿/, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  return HEADER_ALIASES[key] ?? "";
}

const defaultId = (): string => crypto.randomUUID();

/** Parses and validates CSV text. Valid rows are returned even when other rows fail. */
export function parseInvoiceCsv(text: string, makeId: () => string = defaultId): CsvParseResult {
  if (text.length > MAX_UPLOAD_BYTES) {
    return {
      invoices: [],
      errors: [{ row: 0, field: "file", message: "File is larger than 5 MB" }],
      totalRows: 0,
    };
  }

  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => canonicalHeader(h) || h.trim(),
  });

  const headers = parsed.meta.fields ?? [];
  const missing = REQUIRED_CSV_COLUMNS.filter((c) => !headers.includes(c));
  if (missing.length > 0) {
    return {
      invoices: [],
      errors: missing.map((c) => ({ row: 1, field: c, message: `Missing required column "${c}"` })),
      totalRows: parsed.data.length,
    };
  }

  const errors: RowError[] = [];
  const invoices: Invoice[] = [];
  const rows = parsed.data.slice(0, MAX_INVOICE_ROWS);
  if (parsed.data.length > MAX_INVOICE_ROWS) {
    errors.push({
      row: 0,
      field: "file",
      message: `Only the first ${MAX_INVOICE_ROWS.toLocaleString("en-IN")} rows were read`,
    });
  }

  for (const e of parsed.errors) {
    if (e.code === "TooManyFields" || e.code === "TooFewFields") continue; // handled per row
    errors.push({ row: (e.row ?? -1) + 2, field: "file", message: e.message });
  }

  rows.forEach((raw, index) => {
    const rowNumber = index + 2;
    const input: Record<string, string> = {};
    for (const column of CSV_COLUMNS) {
      const value = raw[column];
      if (typeof value === "string") {
        input[column] = TEXT_FIELDS.includes(column) ? sanitizeText(value) : value;
      }
    }
    const result = csvRowSchema.safeParse(input);
    if (result.success) {
      invoices.push({ id: makeId(), ...result.data });
    } else {
      for (const issue of result.error.issues) {
        errors.push({
          row: rowNumber,
          field: issue.path.join(".") || "row",
          message: issue.message,
        });
      }
    }
  });

  return { invoices, errors, totalRows: parsed.data.length };
}

type Cell = string | number | boolean | null | undefined;

/** Serialises rows to CSV with every text cell neutralised against formula injection. */
export function toCsv(columns: readonly string[], rows: readonly Cell[][]): string {
  const safe = rows.map((row) =>
    row.map((cell) => (typeof cell === "string" ? neutralizeFormula(cell) : (cell ?? ""))),
  );
  return Papa.unparse({ fields: [...columns], data: safe });
}

/** Exports invoices in the same format the importer accepts (round-trippable). */
export function invoicesToCsv(invoices: readonly Invoice[]): string {
  return toCsv(
    CSV_COLUMNS,
    invoices.map((inv) =>
      CSV_COLUMNS.map((c) => (c === "hasWrittenAgreement" ? (inv[c] ? "yes" : "no") : inv[c])),
    ),
  );
}

/** Checks a user-selected file before reading it. Returns an error message or null. */
export function validateCsvFile(file: { name: string; size: number; type: string }): string | null {
  const looksLikeCsv = /\.(csv|xml)$/i.test(file.name) || file.type === "text/csv";
  if (!looksLikeCsv) return "Please choose a .csv file or a Tally .xml export";
  if (file.size === 0) return "The file is empty";
  if (file.size > MAX_UPLOAD_BYTES) return "File is larger than 5 MB";
  return null;
}
