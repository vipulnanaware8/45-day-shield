import { parseInvoiceCsv } from "./csv";
import { TallyImportError, isPurchaseBill, isTallyXml, tallyXmlToCsv } from "./tally";

const voucher = (type: string, no: string, party: string, date: string, amount: string) => `
  <TALLYMESSAGE><VOUCHER VCHTYPE="${type}">
    <DATE>${date}</DATE><VOUCHERTYPENAME>${type}</VOUCHERTYPENAME>
    <VOUCHERNUMBER>${no}</VOUCHERNUMBER><PARTYLEDGERNAME>${party}</PARTYLEDGERNAME>
    <ALLLEDGERENTRIES.LIST><LEDGERNAME>Purchases</LEDGERNAME><AMOUNT>-${amount}</AMOUNT></ALLLEDGERENTRIES.LIST>
    <ALLLEDGERENTRIES.LIST><LEDGERNAME>${party}</LEDGERNAME><AMOUNT>${amount}</AMOUNT></ALLLEDGERENTRIES.LIST>
  </VOUCHER></TALLYMESSAGE>`;
const envelope = (body: string) =>
  `<ENVELOPE><BODY><IMPORTDATA><REQUESTDATA>${body}</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`;

describe("tallyXmlToCsv", () => {
  it("imports purchase vouchers and skips sales", () => {
    const xml = envelope(
      voucher("Purchase", "P-1", "Pune Gears", "20250501", "118000.00") +
        voucher("Sales", "S-1", "A Customer", "20250502", "5000.00"),
    );
    const result = parseInvoiceCsv(tallyXmlToCsv(xml));
    expect(result.errors).toEqual([]);
    expect(result.invoices).toHaveLength(1);
    expect(result.invoices[0]).toMatchObject({
      invoiceNo: "P-1",
      supplierName: "Pune Gears",
      invoiceDate: "2025-05-01",
      amount: 118000,
    });
  });

  it("skips purchase orders, which are not bills, but keeps custom purchase types", () => {
    const xml = envelope(
      voucher("Purchase Order", "PO-7", "Pune Gears", "20250501", "500000.00") +
        voucher("Purchase - GST", "P-9", "Deccan Castings", "20250503", "25000.00"),
    );
    const result = parseInvoiceCsv(tallyXmlToCsv(xml));
    expect(result.invoices.map((i) => i.invoiceNo)).toEqual(["P-9"]);
  });

  it("rejects a file that has only purchase orders", () => {
    const xml = envelope(voucher("Purchase Order", "PO-1", "C", "20250501", "1"));
    expect(() => tallyXmlToCsv(xml)).toThrow(/No purchase/);
  });

  it.each([
    ["Purchase", true],
    ["purchase", true],
    ["Purchase - GST", true],
    ["Local Purchase", true],
    ["Purchase Order", false],
    ["Purchase Orders", false],
    ["Sales", false],
    ["Receipt Note", false],
  ])("classifies the voucher type %j as a bill: %s", (type, expected) => {
    expect(isPurchaseBill(type)).toBe(expected);
  });

  it("neutralises formula injection in party names", () => {
    const csv = tallyXmlToCsv(
      envelope(voucher("Purchase", "P-2", "=HYPERLINK(1)", "20250501", "10")),
    );
    expect(csv).not.toMatch(/,=HYPERLINK/);
  });

  it.each([
    ["a DOCTYPE (entity expansion)", '<!DOCTYPE x [<!ENTITY a "b">]><ENVELOPE/>', /DOCTYPE/],
    ["malformed XML", "<ENVELOPE><VOUCHER>", /not a valid XML/],
    ["no purchase vouchers", envelope(voucher("Sales", "S", "C", "20250501", "1")), /No purchase/],
  ])("rejects %s", (_label, xml, message) => {
    expect(() => tallyXmlToCsv(xml)).toThrow(TallyImportError);
    expect(() => tallyXmlToCsv(xml)).toThrow(message);
  });

  it("recognises Tally files by extension", () => {
    expect(isTallyXml("DayBook.XML")).toBe(true);
    expect(isTallyXml("bills.csv")).toBe(false);
  });
});
