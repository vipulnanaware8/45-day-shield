import "@testing-library/jest-dom/vitest";

// jsdom has no layout engine; Recharts only needs the observer to exist.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

afterEach(() => {
  if (typeof window !== "undefined") window.localStorage.clear();
});
