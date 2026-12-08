# Architecture

## Layers

| Layer    | Folder             | Rule                                                                                                                                                                       |
| -------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain   | `src/lib/domain`   | Pure TypeScript: legal rules (coverage, deadline, Sec 16 interest, 43B(h)), optimiser, forecast, letters, report. No React, no I/O, no clock: every function takes `asOf`. |
| Services | `src/lib/services` | I/O at the edges: CSV and Tally XML import, storage (versioned, schema-validated), exports, calendar, optional Gemini translation.                                         |
| UI       | `src/components`   | Small feature components reading one store (`store-provider.tsx`). Shared building blocks in `components/ui`.                                                              |
| Routes   | `src/app`          | Thin pages: metadata plus one feature view.                                                                                                                                |
| Build    | `scripts`          | Post-build hardening: per-page hash-based CSP, route payload paths.                                                                                                        |

## Data flow

```
CSV / Tally XML / form → Zod validation + sanitising → store (localStorage)
      → assessAll(invoices, settings) → dashboard · plan · forecast · letters · report
```

## Key decisions

- **No backend.** Invoice data never leaves the browser, so there is no server to breach or scale.
- **Deterministic engine.** `asOf` is an input, never `Date.now()`, so results are reproducible and testable.
- **Fractional knapsack optimiser.** Linear benefits plus part-payments make greedy-by-benefit-density provably optimal.
- **One import path.** Tally XML is converted to CSV and goes through the same validation, limits and formula-injection guard.
- **Strict CSP on a static host.** Each page allows only its own inline scripts by SHA-256 hash.
