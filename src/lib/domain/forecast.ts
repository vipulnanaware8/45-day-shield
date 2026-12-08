import { addDays, maxDate } from "./dates";
import { roundMoney } from "./money";
import type { Assessment, IsoDate } from "./types";

export interface CashFlowItem {
  date: IsoDate;
  amount: number;
  label: string;
}

export interface ForecastPoint {
  date: IsoDate;
  inflow: number;
  outflow: number;
  balance: number;
}

export interface Forecast {
  points: ForecastPoint[];
  totalInflow: number;
  totalOutflow: number;
  closingBalance: number;
  minBalance: number;
  minBalanceDate: IsoDate;
  /** First date the balance goes below zero, or null. */
  firstShortfallDate: IsoDate | null;
}

export interface ForecastInput {
  openingBalance: number;
  inflows: readonly CashFlowItem[];
  assessments: readonly Assessment[];
  asOf: IsoDate;
  horizonDays: number;
}

function addToBucket(map: Map<IsoDate, number>, date: IsoDate, amount: number): void {
  map.set(date, (map.get(date) ?? 0) + amount);
}

/**
 * Projects the daily cash balance from `asOf` for `horizonDays` days, assuming every
 * outstanding invoice is paid on its deadline (or today, if already overdue).
 */
export function forecastCash(input: ForecastInput): Forecast {
  const { openingBalance, inflows, assessments, asOf } = input;
  const horizonDays = Math.max(0, Math.floor(input.horizonDays));
  const end = addDays(asOf, horizonDays);

  const inByDate = new Map<IsoDate, number>();
  const outByDate = new Map<IsoDate, number>();

  for (const item of inflows) {
    if (item.amount > 0 && item.date >= asOf && item.date <= end) {
      addToBucket(inByDate, item.date, item.amount);
    }
  }
  for (const a of assessments) {
    if (a.outstanding <= 0) continue;
    const payOn = maxDate(a.deadline, asOf);
    if (payOn <= end) addToBucket(outByDate, payOn, a.outstanding);
  }

  const points: ForecastPoint[] = [];
  let balance = openingBalance;
  let totalInflow = 0;
  let totalOutflow = 0;
  let minBalance = Number.POSITIVE_INFINITY;
  let minBalanceDate = asOf;
  let firstShortfallDate: IsoDate | null = null;

  for (let day = 0; day <= horizonDays; day += 1) {
    const date = addDays(asOf, day);
    const inflow = roundMoney(inByDate.get(date) ?? 0);
    const outflow = roundMoney(outByDate.get(date) ?? 0);
    balance = roundMoney(balance + inflow - outflow);
    totalInflow += inflow;
    totalOutflow += outflow;
    points.push({ date, inflow, outflow, balance });
    if (balance < minBalance) {
      minBalance = balance;
      minBalanceDate = date;
    }
    if (balance < 0 && firstShortfallDate === null) firstShortfallDate = date;
  }

  return {
    points,
    totalInflow: roundMoney(totalInflow),
    totalOutflow: roundMoney(totalOutflow),
    closingBalance: balance,
    minBalance,
    minBalanceDate,
    firstShortfallDate,
  };
}

export interface ForecastWeek {
  from: IsoDate;
  to: IsoDate;
  inflow: number;
  outflow: number;
  /** Balance at the end of the period. */
  balance: number;
}

/** Groups daily projection points into periods of `stepDays` (default: weeks). */
export function summarizeByWeek(points: readonly ForecastPoint[], stepDays = 7): ForecastWeek[] {
  const weeks: ForecastWeek[] = [];
  for (let i = 0; i < points.length; i += stepDays) {
    const week = points.slice(i, i + stepDays);
    const first = week[0];
    const last = week.at(-1);
    if (!first || !last) continue; // unreachable: i < points.length guarantees one point
    weeks.push({
      from: first.date,
      to: last.date,
      inflow: roundMoney(week.reduce((s, p) => s + p.inflow, 0)),
      outflow: roundMoney(week.reduce((s, p) => s + p.outflow, 0)),
      balance: last.balance,
    });
  }
  return weeks;
}
