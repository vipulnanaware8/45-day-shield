import type {} from "@testing-library/jest-dom/vitest"; // matcher types for `expect`
import * as domMatchers from "@testing-library/jest-dom/matchers";

// Register the DOM matchers on the same global `expect` the tests use (`globals: true`),
// rather than on the `vitest` module instance that jest-dom imports from node_modules:
// a run where those two differ fails every DOM assertion with "Invalid Chai property".
expect.extend(domMatchers);

// jsdom has no layout engine; Recharts only needs the observer to exist.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

afterEach(() => {
  if (typeof window !== "undefined") window.localStorage.clear();
});
