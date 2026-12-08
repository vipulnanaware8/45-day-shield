import { MAX_INVOICE_ROWS } from "@/lib/domain/constants";
import { toCsv } from "./csv";

/**
 * Converts a Tally (ERP 9 / Prime) voucher export in XML into the CSV format the importer
 * already validates. Only purchase vouchers are kept: they are the bills payable to suppliers.
 * Supplier MSME details are not in voucher exports, so they are completed in the app.
 */

export class TallyImportError extends Error {}

const COLUMNS = ["invoice_no", "supplier_name", "invoice_date", "amount"] as const;

/** True for a file the importer should treat as Tally XML. */
export function isTallyXml(fileName: string): boolean {
  return /\.xml$/i.test(fileName);
}

function text(parent: Element, tag: string): string {
  return parent.getElementsByTagName(tag)[0]?.textContent?.trim() ?? "";
}

/** Tally dates are yyyymmdd. */
function tallyDate(raw: string): string {
  return /^\d{8}$/.test(raw) ? `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}` : raw;
}

/** The bill amount: the party ledger line if present, else the first amount. */
function voucherAmount(voucher: Element, party: string): string {
  for (const entry of voucher.getElementsByTagName("ALLLEDGERENTRIES.LIST")) {
    if (text(entry, "LEDGERNAME") === party) return text(entry, "AMOUNT").replace("-", "");
  }
  return text(voucher, "AMOUNT").replace("-", "");
}

export function tallyXmlToCsv(xml: string): string {
  // Entity declarations enable expansion attacks; Tally exports never contain them.
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
    throw new TallyImportError("This XML file contains a DOCTYPE and cannot be imported.");
  }
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) {
    throw new TallyImportError("This is not a valid XML file.");
  }
  const vouchers = [...doc.getElementsByTagName("VOUCHER")].filter((v) =>
    /purchase/i.test(v.getAttribute("VCHTYPE") ?? text(v, "VOUCHERTYPENAME")),
  );
  if (vouchers.length === 0) {
    throw new TallyImportError(
      "No purchase vouchers found. Export the Day Book or Purchase Register as XML from Tally.",
    );
  }
  const rows = vouchers.slice(0, MAX_INVOICE_ROWS + 1).map((v) => {
    const party = text(v, "PARTYLEDGERNAME");
    return [
      text(v, "REFERENCE") || text(v, "VOUCHERNUMBER"),
      party,
      tallyDate(text(v, "DATE")),
      voucherAmount(v, party),
    ];
  });
  return toCsv(COLUMNS, rows);
}
