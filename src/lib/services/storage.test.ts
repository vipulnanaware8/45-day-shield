import { makeInvoice } from "@/lib/domain/test-utils";
import { STORAGE_KEY, clearData, loadData, saveData } from "./storage";
import { emptyData } from "./store";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

describe("storage", () => {
  it("round-trips data but always restores asOf to the given day", () => {
    const store = memoryStorage();
    const data = {
      ...emptyData("2025-01-01"),
      invoices: [makeInvoice()],
      openingBalance: 5_000,
      inflows: [{ date: "2025-02-01", amount: 1_000, label: "Receipt" }],
    };
    expect(saveData(data, store)).toBe(true);
    expect(store.map.get(STORAGE_KEY)).not.toContain("asOf");
    const loaded = loadData("2025-06-20", store);
    expect(loaded).toEqual({ ...data, settings: { ...data.settings, asOf: "2025-06-20" } });
  });

  it("returns null when nothing is saved or storage is unavailable", () => {
    expect(loadData("2025-06-20", memoryStorage())).toBeNull();
    expect(loadData("2025-06-20", null)).toBeNull();
    expect(saveData(emptyData("2025-06-20"), null)).toBe(false);
  });

  it("discards tampered or corrupt data", () => {
    const store = memoryStorage();
    store.setItem(STORAGE_KEY, JSON.stringify({ version: 1, invoices: [{ id: "x" }] }));
    expect(loadData("2025-06-20", store)).toBeNull();
    expect(store.map.has(STORAGE_KEY)).toBe(false);

    store.setItem(STORAGE_KEY, "{not json");
    expect(loadData("2025-06-20", store)).toBeNull();
  });

  it("reports failure when storage is full", () => {
    const store = {
      ...memoryStorage(),
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(saveData(emptyData("2025-06-20"), store)).toBe(false);
  });

  it("clears data and tolerates failures", () => {
    const store = memoryStorage();
    store.setItem(STORAGE_KEY, "x");
    clearData(store);
    expect(store.map.size).toBe(0);
    expect(() =>
      clearData({
        ...store,
        removeItem: () => {
          throw new Error("denied");
        },
      }),
    ).not.toThrow();
    expect(() => clearData(null)).not.toThrow();
  });

  it("uses window.localStorage by default", () => {
    window.localStorage.clear();
    expect(saveData(emptyData("2025-06-20"))).toBe(true);
    expect(loadData("2025-06-21")?.settings.asOf).toBe("2025-06-21");
    clearData();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
