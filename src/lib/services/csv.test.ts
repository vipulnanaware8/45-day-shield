import { MAX_INVOICE_ROWS } from "@/lib/domain/constants";
import { makeInvoice } from "@/lib/domain/test-utils";
import { canonicalHeader, invoicesToCsv, parseInvoiceCsv, toCsv, validateCsvFile } from "./csv";

let n = 0;
const ids = () => `id-${++n}`;

const HEADER = "invoiceNo,supplierName,udyamNo,msmeCategory,enterpriseType,invoiceDate,amount";

describe("canonicalHeader", () => {
  it.each([
    ["Invoice No.", "invoiceNo"],
    ["invoice_date", "invoiceDate"],
    ["﻿Vendor Name", "supplierName"],
    ["Udyam Registration Number", "udyamNo"],
    ["Credit Period", "agreedCreditDays"],
    ["Something else", ""],
  ])("%j → %j", (raw, expected) => {
    expect(canonicalHeader(raw)).toBe(expected);
  });
});

describe("parseInvoiceCsv", () => {
  it("imports valid rows and reports invalid ones with spreadsheet row numbers", () => {
    const csv = [
      HEADER,
      'INV-1,Shree Ganesh,UDYAM-MH-26-0104521,MICRO,MANUFACTURER,01/05/2025,"1,00,000"',
      "INV-2,Bad Date Ltd,,NONE,SERVICE,31/02/2025,5000",
      "INV-3,Zero Ltd,,NONE,SERVICE,2025-05-01,0",
      "",
    ].join("\n");
    const result = parseInvoiceCsv(csv, ids);
    expect(result.totalRows).toBe(3);
    expect(result.invoices).toHaveLength(1);
    expect(result.invoices[0]).toMatchObject({
      invoiceNo: "INV-1",
      amount: 100_000,
      invoiceDate: "2025-05-01",
    });
    expect(result.invoices[0]!.id).toMatch(/^id-/);
    expect(result.errors).toEqual([
      { row: 3, field: "invoiceDate", message: expect.stringContaining("valid date") },
      { row: 4, field: "amount", message: "Must be greater than zero" },
    ]);
  });

  it("accepts aliased headers from accounting exports", () => {
    const csv = "Bill No,Party Name,Bill Date,Bill Amount\nB-9,Kothrud Freight,2025-05-01,1200";
    const result = parseInvoiceCsv(csv, ids);
    expect(result.errors).toEqual([]);
    expect(result.invoices[0]).toMatchObject({
      invoiceNo: "B-9",
      supplierName: "Kothrud Freight",
      msmeCategory: "NONE",
    });
  });

  it("reports missing required columns", () => {
    const result = parseInvoiceCsv("invoiceNo,amount\nA,1", ids);
    expect(result.invoices).toEqual([]);
    expect(result.errors.map((e) => e.field)).toEqual(["supplierName", "invoiceDate"]);
  });

  it("neutralises formula injection in text fields", () => {
    const csv = `${HEADER}\n"=HYPERLINK(""http://evil"")",@Evil Corp,,NONE,SERVICE,2025-05-01,100`;
    const result = parseInvoiceCsv(csv, ids);
    expect(result.invoices[0]!.invoiceNo.startsWith("'=")).toBe(true);
    expect(result.invoices[0]!.supplierName).toBe("'@Evil Corp");
  });

  it("rejects oversized input", () => {
    const result = parseInvoiceCsv("x".repeat(5 * 1024 * 1024 + 1), ids);
    expect(result.errors[0]!.message).toMatch(/5 MB/);
  });

  it("caps the number of rows", () => {
    const row = "I,S,,NONE,SERVICE,2025-05-01,1";
    const csv = [HEADER, ...Array.from({ length: MAX_INVOICE_ROWS + 3 }, () => row)].join("\n");
    const result = parseInvoiceCsv(csv, ids);
    expect(result.invoices).toHaveLength(MAX_INVOICE_ROWS);
    expect(result.errors[0]).toMatchObject({ row: 0, field: "file" });
  });

  it("surfaces malformed quoting as a file error", () => {
    const result = parseInvoiceCsv(`${HEADER}\n"INV-1,S,,NONE,SERVICE,2025-05-01,1`, ids);
    expect(result.errors.some((e) => e.field === "file")).toBe(true);
  });
});

describe("export", () => {
  it("round-trips invoices through CSV", () => {
    const original = [
      makeInvoice({ invoiceNo: "RT-1", paidAmount: 5_000, paidDate: "2025-05-10" }),
      makeInvoice({ invoiceNo: "RT-2", hasWrittenAgreement: false, agreedCreditDays: undefined }),
    ];
    const back = parseInvoiceCsv(invoicesToCsv(original), ids);
    expect(back.errors).toEqual([]);
    expect(back.invoices.map(({ id: _id, ...rest }) => rest)).toEqual(
      original.map(({ id: _id, ...rest }) => rest),
    );
  });

  it("neutralises dangerous cells on export", () => {
    const csv = toCsv(["a", "b", "c"], [["=1+1", 42, null]]);
    expect(csv).toBe("a,b,c\r\n'=1+1,42,");
  });
});

describe("validateCsvFile", () => {
  it.each([
    [{ name: "data.csv", size: 10, type: "" }, null],
    [{ name: "DATA.CSV", size: 10, type: "" }, null],
    [{ name: "data", size: 10, type: "text/csv" }, null],
    [
      { name: "data.xlsx", size: 10, type: "application/vnd.ms-excel" },
      "Please choose a .csv file or a Tally .xml export",
    ],
    [{ name: "data.csv", size: 0, type: "text/csv" }, "The file is empty"],
    [{ name: "data.csv", size: 6 * 1024 * 1024, type: "text/csv" }, "File is larger than 5 MB"],
  ])("%j → %j", (file, expected) => {
    expect(validateCsvFile(file)).toBe(expected);
  });
});
