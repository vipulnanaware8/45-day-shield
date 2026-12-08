import { assessAll } from "@/lib/domain/assess";
import { TEST_SETTINGS, makeInvoice } from "@/lib/domain/test-utils";
import { deadlinesToIcs, googleCalendarUrl, upcomingDeadlines } from "./calendar";

const settings = { ...TEST_SETTINGS, asOf: "2025-06-01" };

const [open, paid, medium, overdue] = assessAll(
  [
    makeInvoice({ id: "open", supplierName: "Shree, Tools; Pune" }),
    makeInvoice({ paidAmount: 100_000, paidDate: "2025-05-20" }),
    makeInvoice({ msmeCategory: "MEDIUM" }),
    makeInvoice({ invoiceDate: "2025-01-01" }),
  ],
  settings,
);

describe("calendar export", () => {
  it("keeps only covered, unpaid invoices whose deadline has not passed", () => {
    expect(upcomingDeadlines([open!, paid!, medium!, overdue!])).toEqual([open]);
  });

  it("builds an all-day Google Calendar link on the legal deadline", () => {
    const url = new URL(googleCalendarUrl(open!));
    expect(url.origin).toBe("https://calendar.google.com");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("dates")).toBe("20250615/20250616");
    expect(url.searchParams.get("text")).toContain("Shree, Tools; Pune");
  });

  it("writes escaped, folded iCalendar events", () => {
    const ics = deadlinesToIcs([open!], settings.asOf);
    expect(ics).toContain("DTSTART;VALUE=DATE:20250615\r\n");
    expect(ics.replaceAll("\r\n ", "")).toContain("Shree\\, Tools\\; Pune");
    const encoder = new TextEncoder();
    for (const line of ics.split("\r\n")) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
  });
});
