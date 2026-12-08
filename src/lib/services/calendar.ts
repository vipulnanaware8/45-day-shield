import { addDays } from "@/lib/domain/dates";
import { formatInr } from "@/lib/domain/money";
import type { Assessment, IsoDate } from "@/lib/domain/types";

const GOOGLE_CALENDAR_URL = "https://calendar.google.com/calendar/render";

/** RFC 5545 §3.1 — content lines are folded at 75 octets. */
const ICS_LINE_OCTETS = 75;

const compact = (iso: IsoDate) => iso.replaceAll("-", "");

function eventTitle(a: Assessment): string {
  return `Pay ${a.invoice.supplierName} — ${formatInr(a.outstanding)} (MSME deadline)`;
}

function eventDetails(a: Assessment): string {
  return `Invoice ${a.invoice.invoiceNo}. Last day to pay within the ${a.creditDays}-day limit of Section 15, MSMED Act 2006.`;
}

/** True when a covered invoice is unpaid and its deadline is today or later. */
export function hasUpcomingDeadline(a: Assessment): boolean {
  return a.covered && a.outstanding > 0 && a.daysRemaining >= 0;
}

/** Invoices that still have a payment deadline ahead of them (or today). */
export function upcomingDeadlines(assessments: readonly Assessment[]): Assessment[] {
  return assessments.filter(hasUpcomingDeadline);
}

/**
 * Link that opens Google Calendar with an all-day event on the legal deadline. Nothing is
 * sent until the user clicks it, and no API key or sign-in permission is needed by this app.
 */
export function googleCalendarUrl(a: Assessment): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: eventTitle(a),
    details: eventDetails(a),
    dates: `${compact(a.deadline)}/${compact(addDays(a.deadline, 1))}`,
  });
  return `${GOOGLE_CALENDAR_URL}?${params.toString()}`;
}

function escapeIcs(text: string): string {
  return text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
}

const utf8 = new TextEncoder();

function foldLine(line: string): string {
  let folded = "";
  let octets = 0;
  for (const char of line) {
    const size = utf8.encode(char).length;
    if (octets + size > ICS_LINE_OCTETS) {
      folded += "\r\n ";
      octets = 1;
    }
    folded += char;
    octets += size;
  }
  return folded;
}

/** iCalendar file of every upcoming deadline, importable into Google Calendar in one step. */
export function deadlinesToIcs(assessments: readonly Assessment[], asOf: IsoDate): string {
  const events = upcomingDeadlines(assessments).flatMap((a) => [
    "BEGIN:VEVENT",
    `UID:${a.invoice.id}@45-day-shield`,
    `DTSTAMP:${compact(asOf)}T000000Z`,
    `DTSTART;VALUE=DATE:${compact(a.deadline)}`,
    `DTEND;VALUE=DATE:${compact(addDays(a.deadline, 1))}`,
    `SUMMARY:${escapeIcs(eventTitle(a))}`,
    `DESCRIPTION:${escapeIcs(eventDetails(a))}`,
    "BEGIN:VALARM",
    "TRIGGER:-P3D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcs(eventTitle(a))}`,
    "END:VALARM",
    "END:VEVENT",
  ]);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//45-Day Shield//MSME deadlines//EN",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
  ];
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}
