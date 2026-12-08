import { FY_END_DAY, FY_END_MONTH, MS_PER_DAY } from "./constants";
import type { IsoDate } from "./types";

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_RE = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/;

function utcMs(year: number, month: number, day: number): number | null {
  const ms = Date.UTC(year, month - 1, day);
  const d = new Date(ms);
  const roundTrips =
    d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
  return roundTrips ? ms : null;
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, "0");
}

/** True when `value` is a real calendar date in `yyyy-mm-dd` form (rejects 2025-02-30). */
export function isValidIsoDate(value: string): boolean {
  const m = ISO_RE.exec(value);
  return m !== null && utcMs(Number(m[1]), Number(m[2]), Number(m[3])) !== null;
}

/** Real-world data reuses a small set of dates, so parsed values are memoised (bounded). */
const PARSE_CACHE_LIMIT = 20_000;
const parseCache = new Map<string, number>();

/** Converts an ISO date to UTC epoch milliseconds. Throws on invalid input. */
export function parseIsoDate(iso: IsoDate): number {
  const cached = parseCache.get(iso);
  if (cached !== undefined) return cached;
  const m = ISO_RE.exec(iso);
  const ms = m ? utcMs(Number(m[1]), Number(m[2]), Number(m[3])) : null;
  if (ms === null) throw new RangeError(`Invalid ISO date: "${iso}"`);
  if (parseCache.size >= PARSE_CACHE_LIMIT) parseCache.clear();
  parseCache.set(iso, ms);
  return ms;
}

const formatCache = new Map<number, IsoDate>();

/** Formats UTC epoch milliseconds as an ISO date (memoised; date strings repeat heavily). */
export function toIsoDate(ms: number): IsoDate {
  const cached = formatCache.get(ms);
  if (cached !== undefined) return cached;
  const iso = new Date(ms).toISOString().slice(0, 10);
  if (formatCache.size >= PARSE_CACHE_LIMIT) formatCache.clear();
  formatCache.set(ms, iso);
  return iso;
}

/**
 * Parses the date formats Indian accounting exports commonly use:
 * `yyyy-mm-dd`, `dd-mm-yyyy`, `dd/mm/yyyy` and `dd.mm.yyyy`. Returns null if invalid.
 */
export function normalizeDate(input: string): IsoDate | null {
  const value = input.trim();
  if (isValidIsoDate(value)) return value;
  const m = DMY_RE.exec(value);
  if (!m) return null;
  const ms = utcMs(Number(m[3]), Number(m[2]), Number(m[1]));
  return ms === null ? null : toIsoDate(ms);
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  return toIsoDate(parseIsoDate(iso) + days * MS_PER_DAY);
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function diffDays(from: IsoDate, to: IsoDate): number {
  return Math.round((parseIsoDate(to) - parseIsoDate(from)) / MS_PER_DAY);
}

/** 31 March that closes the Indian financial year containing `iso`. */
export function fyEndFor(iso: IsoDate): IsoDate {
  parseIsoDate(iso); // validates (cached)
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  const endYear = month > FY_END_MONTH ? year + 1 : year;
  return `${endYear}-${pad(FY_END_MONTH)}-${pad(FY_END_DAY)}`;
}

/** Label such as "FY 2025-26" for the financial year containing `iso`. */
export function fyLabel(iso: IsoDate): string {
  const endYear = Number(fyEndFor(iso).slice(0, 4));
  return `FY ${endYear - 1}-${pad(endYear % 100)}`;
}

/** Today's date in the user's local time zone. */
export function todayIso(now: Date = new Date()): IsoDate {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const displayFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Human-readable date such as "15 Jun 2025" (time-zone safe). */
export function formatDate(iso: IsoDate): string {
  return displayFormatter.format(parseIsoDate(iso));
}

export function maxDate(a: IsoDate, b: IsoDate): IsoDate {
  return a >= b ? a : b;
}

export function minDate(a: IsoDate, b: IsoDate): IsoDate {
  return a <= b ? a : b;
}
