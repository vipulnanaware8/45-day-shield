import { settingsSchema } from "@/lib/domain/schemas";
import type { Settings } from "@/lib/domain/types";

/** Common effective tax rates (base + surcharge + 4% cess). */
export const TAX_PRESETS: ReadonlyArray<[string, number]> = [
  ["Company, Sec 115BAA — 25.168%", 0.25168],
  ["Firm / LLP, income ≤ ₹1 Cr — 31.2%", 0.312],
  ["Firm / LLP, income > ₹1 Cr — 34.944%", 0.34944],
];

export type SettingsErrors = Partial<Record<keyof Settings, string>>;

/** Text the user typed; rates are percentages. */
export interface SettingsInput {
  taxRate: string;
  bankRate: string;
  dueSoonDays: string;
  asOf: string;
}

/** 0.25168 → "25.168" (three decimals, no float noise). */
export const toPercent = (fraction: number): string =>
  String(Math.round(fraction * 100_000) / 1000);

const fromPercent = (text: string): number =>
  text.trim() === "" ? Number.NaN : Number(text) / 100;

/** Validates settings input; returns settings or one readable error per field. */
export function parseSettingsInput(
  input: SettingsInput,
): { ok: true; settings: Settings } | { ok: false; errors: SettingsErrors } {
  const result = settingsSchema.safeParse({
    taxRate: fromPercent(input.taxRate),
    bankRate: fromPercent(input.bankRate),
    dueSoonDays: input.dueSoonDays,
    asOf: input.asOf,
  });
  if (result.success) return { ok: true, settings: result.data };
  const errors: SettingsErrors = {};
  for (const issue of result.error.issues) {
    errors[issue.path[0] as keyof Settings] ??= issue.message.replace(
      /Invalid input.*/,
      "Enter a valid number",
    );
  }
  return { ok: false, errors };
}
