/** Rounds a rupee amount to paise (2 decimals), avoiding floating-point drift like 0.1 + 0.2. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrCompactFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Formats rupees with Indian digit grouping, e.g. ₹1,23,456. */
export function formatInr(value: number): string {
  return inrFormatter.format(value);
}

/** Compact Indian format, e.g. ₹1.2L or ₹3.4Cr. */
export function formatInrCompact(value: number): string {
  return inrCompactFormatter.format(value);
}

export function formatPercent(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}
