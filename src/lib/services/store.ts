import {
  DEFAULT_BANK_RATE,
  DEFAULT_DUE_SOON_DAYS,
  DEFAULT_TAX_RATE,
  MAX_INVOICE_ROWS,
} from "@/lib/domain/constants";
import type { CashFlowItem } from "@/lib/domain/forecast";
import type { Invoice, IsoDate, Settings } from "@/lib/domain/types";

/** Everything the user owns. Pure data — derived values are computed, never stored. */
export interface AppData {
  invoices: Invoice[];
  settings: Settings;
  openingBalance: number;
  inflows: CashFlowItem[];
}

export type Action =
  | { type: "replaceAll"; data: AppData }
  | { type: "importInvoices"; invoices: Invoice[]; mode: "replace" | "append" }
  | { type: "upsertInvoice"; invoice: Invoice }
  | { type: "deleteInvoice"; id: string }
  | { type: "updateSettings"; settings: Partial<Settings> }
  | { type: "setOpeningBalance"; amount: number }
  | { type: "addInflow"; inflow: CashFlowItem }
  | { type: "removeInflow"; index: number }
  | { type: "clearAll" };

export function defaultSettings(asOf: IsoDate): Settings {
  return {
    taxRate: DEFAULT_TAX_RATE,
    bankRate: DEFAULT_BANK_RATE,
    dueSoonDays: DEFAULT_DUE_SOON_DAYS,
    asOf,
  };
}

export function emptyData(asOf: IsoDate): AppData {
  return { invoices: [], settings: defaultSettings(asOf), openingBalance: 0, inflows: [] };
}

/** Pure reducer for application data. Enforces the row cap on every path that adds invoices. */
export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case "replaceAll":
      return action.data;
    case "importInvoices": {
      const base = action.mode === "replace" ? [] : state.invoices;
      return { ...state, invoices: [...base, ...action.invoices].slice(0, MAX_INVOICE_ROWS) };
    }
    case "upsertInvoice": {
      const exists = state.invoices.some((i) => i.id === action.invoice.id);
      if (exists) {
        return {
          ...state,
          invoices: state.invoices.map((i) => (i.id === action.invoice.id ? action.invoice : i)),
        };
      }
      if (state.invoices.length >= MAX_INVOICE_ROWS) return state;
      return { ...state, invoices: [...state.invoices, action.invoice] };
    }
    case "deleteInvoice":
      return { ...state, invoices: state.invoices.filter((i) => i.id !== action.id) };
    case "updateSettings":
      return { ...state, settings: { ...state.settings, ...action.settings } };
    case "setOpeningBalance":
      return { ...state, openingBalance: action.amount };
    case "addInflow":
      return {
        ...state,
        inflows: [...state.inflows, action.inflow].sort((a, b) => a.date.localeCompare(b.date)),
      };
    case "removeInflow":
      return { ...state, inflows: state.inflows.filter((_, i) => i !== action.index) };
    case "clearAll":
      return emptyData(state.settings.asOf);
  }
}
