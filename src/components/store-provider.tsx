"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { assessAll } from "@/lib/domain/assess";
import { todayIso } from "@/lib/domain/dates";
import { computeKpis } from "@/lib/domain/kpis";
import type { Assessment, Kpis } from "@/lib/domain/types";
import { buildSampleData } from "@/lib/services/sample-data";
import { clearData, loadData, saveData } from "@/lib/services/storage";
import { type Action, type AppData, emptyData, reducer } from "@/lib/services/store";

interface StoreValue {
  data: AppData;
  /** False during server render and the first client render (before saved data is read). */
  ready: boolean;
  assessments: Assessment[];
  kpis: Kpis;
  dispatch: (action: Action) => void;
  loadSample: () => void;
  clearAll: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

const noopSubscribe = () => () => {};

/** True only in the browser after hydration — avoids server/client markup mismatches. */
function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

interface InternalState {
  data: AppData;
  loaded: boolean;
}

type InternalAction = Action | { type: "hydrate"; data: AppData };

function internalReducer(state: InternalState, action: InternalAction): InternalState {
  if (action.type === "hydrate") return { data: action.data, loaded: true };
  return { ...state, data: reducer(state.data, action) };
}

const PLACEHOLDER_DATE = "2000-01-01";

export function StoreProvider({ children }: { children: ReactNode }) {
  const isClient = useIsClient();
  const [state, dispatchInternal] = useReducer(internalReducer, {
    data: emptyData(PLACEHOLDER_DATE),
    loaded: false,
  });

  useEffect(() => {
    if (!isClient || state.loaded) return;
    const today = todayIso();
    dispatchInternal({ type: "hydrate", data: loadData(today) ?? emptyData(today) });
  }, [isClient, state.loaded]);

  useEffect(() => {
    if (state.loaded) saveData(state.data);
  }, [state.data, state.loaded]);

  const dispatch = useCallback((action: Action) => dispatchInternal(action), []);

  const loadSample = useCallback(() => {
    dispatchInternal({ type: "replaceAll", data: buildSampleData(todayIso()) });
  }, []);

  const clearAll = useCallback(() => {
    clearData();
    dispatchInternal({ type: "clearAll" });
  }, []);

  const assessments = useMemo(
    () => assessAll(state.data.invoices, state.data.settings),
    [state.data.invoices, state.data.settings],
  );
  const kpis = useMemo(() => computeKpis(assessments), [assessments]);

  const value = useMemo<StoreValue>(
    () => ({
      data: state.data,
      ready: state.loaded,
      assessments,
      kpis,
      dispatch,
      loadSample,
      clearAll,
    }),
    [state.data, state.loaded, assessments, kpis, dispatch, loadSample, clearAll],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
