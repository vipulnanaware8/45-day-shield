import { z } from "zod";
import { MAX_INVOICE_AMOUNT, MAX_INVOICE_ROWS } from "@/lib/domain/constants";
import { cashFlowItemSchema, invoiceSchema, settingsSchema } from "@/lib/domain/schemas";
import type { AppData } from "./store";

export const STORAGE_KEY = "45-day-shield:v1";
const STORAGE_VERSION = 1;
const MAX_INFLOWS = 500;

/** Persisted shape. `asOf` is never stored so the app always opens on today's date. */
const persistedSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  invoices: z.array(invoiceSchema).max(MAX_INVOICE_ROWS),
  settings: settingsSchema.omit({ asOf: true }),
  openingBalance: z.number().min(-MAX_INVOICE_AMOUNT).max(MAX_INVOICE_AMOUNT),
  inflows: z.array(cashFlowItemSchema).max(MAX_INFLOWS),
});

type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function browserStorage(): KeyValueStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // access can throw in privacy modes
  }
}

/** Loads and validates saved data; corrupt or tampered data is discarded, never trusted. */
export function loadData(
  asOf: string,
  storage: KeyValueStorage | null = browserStorage(),
): AppData | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = persistedSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      storage.removeItem(STORAGE_KEY);
      return null;
    }
    const { invoices, settings, openingBalance, inflows } = parsed.data;
    return { invoices, settings: { ...settings, asOf }, openingBalance, inflows };
  } catch {
    return null;
  }
}

/** Saves data; returns false if storage is unavailable or full. */
export function saveData(
  data: AppData,
  storage: KeyValueStorage | null = browserStorage(),
): boolean {
  if (!storage) return false;
  try {
    const { asOf: _asOf, ...settings } = data.settings;
    void _asOf;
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
    return false;
  }
}

export function clearData(storage: KeyValueStorage | null = browserStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // ignore — nothing else we can do
  }
}
