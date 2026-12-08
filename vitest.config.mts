import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    globals: true,
    // Undo every vi.spyOn after each test, even one that fails before its last line, so a
    // stubbed browser API (such as a throwing localStorage) cannot leak into the next test.
    restoreMocks: true,
    // Full-page component tests are slow when every file runs in parallel.
    testTimeout: 30_000,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      include: [
        "src/lib/**/*.ts",
        "src/components/**/*.tsx",
        "scripts/csp.mjs",
        "scripts/static-path.mjs",
      ],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        // Thin adapter over the Firebase SDK; its callers are tested with a fake generator.
        "src/lib/services/ai/gemini.ts",
        "src/lib/**/types.ts",
        "src/lib/**/test-utils.ts",
        "src/lib/**/index.ts",
      ],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
