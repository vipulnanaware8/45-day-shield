import { z } from "zod";
import { MAX_INVOICE_AMOUNT, MAX_INVOICE_ROWS } from "@/lib/domain/constants";
import { cashFlowItemSchema, invoiceSchema, settingsSchema } from "@/lib/domain/schemas";
import { type AppData, defaultSettings } from "./store";

export const STORAGE_KEY = "45-day-shield:v1";
const STORAGE_VERSION = 1;
const MAX_INFLOWS = 500;

/**
 * The outer shape of the saved JSON. Records inside it are validated one by one, so a single
 * bad record (for example after a validation rule is tightened) costs that record only,
 * not the user's whole dataset.
 */
const envelopeSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  invoices: z.array(z.unknown()).max(MAX_INVOICE_ROWS),
  settings: z.unknown(),
  openingBalance: z.unknown(),
  inflows: z.array(z.unknown()).max(MAX_INFLOWS),
});

/** `asOf` is never stored, so the app always opens on today's date. */
const storedSettingsSchema = settingsSchema.omit({ asOf: true });
const openingBalanceSchema = z.number().min(-MAX_INVOICE_AMOUNT).max(MAX_INVOICE_AMOUNT);

type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function browserStorage(): KeyValueStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // access can throw in privacy modes
  }
}

/** Items that pass `schema`; the rest are dropped and counted. */
function validItems<T>(
  schema: z.ZodType<T>,
  items: readonly unknown[],
): { valid: T[]; dropped: number } {
  const valid: T[] = [];
  for (const item of items) {
    const result = schema.safeParse(item);
    if (result.success) valid.push(result.data);
  }
  return { valid, dropped: items.length - valid.length };
}

/**
 * Loads saved data, validating every record; invalid records are discarded, never trusted.
 * Returns null when nothing usable is saved (unreadable JSON or an unknown format version).
 */
export function loadData(
  asOf: string,
  storage: KeyValueStorage | null = browserStorage(),
): AppData | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const envelope = envelopeSchema.safeParse(JSON.parse(raw));
    if (!envelope.success) {
      storage.removeItem(STORAGE_KEY);
      return null;
    }
    const saved = envelope.data;
    const invoices = validItems(invoiceSchema, saved.invoices);
    const inflows = validItems(cashFlowItemSchema, saved.inflows);
    const settings = storedSettingsSchema.safeParse(saved.settings);
    const balance = openingBalanceSchema.safeParse(saved.openingBalance);
    const dropped = invoices.dropped + inflows.dropped;
    if (dropped > 0) console.warn(`Skipped ${dropped} saved record(s) that failed validation.`);
    return {
      invoices: invoices.valid,
      settings: settings.success ? { ...settings.data, asOf } : defaultSettings(asOf),
      openingBalance: balance.success ? balance.data : 0,
      inflows: inflows.valid,
    };
  } catch {
    return null; // unreadable JSON or storage access denied
  }
}

/** Saves data; returns false if storage is unavailable or full. */
export function saveData(
  data: AppData,
  storage: KeyValueStorage | null = browserStorage(),
): boolean {
  if (!storage) return false;
  const { asOf: _asOf, ...settings } = data.settings;
  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        invoices: data.invoices,
        settings,
        openingBalance: data.openingBalance,
        inflows: data.inflows,
      }),
    );
    return true;
  } catch {
    return false; // quota exceeded or storage blocked
  }
}

export function clearData(storage: KeyValueStorage | null = browserStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked; there is nothing saved that we could remove.
  }
}
