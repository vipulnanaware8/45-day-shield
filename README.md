# 45-Day Shield

[![CI](https://github.com/vipulnanaware8/45-day-shield/actions/workflows/ci.yml/badge.svg)](https://github.com/vipulnanaware8/45-day-shield/actions/workflows/ci.yml)
![Coverage](https://img.shields.io/badge/coverage-97.8%25-brightgreen)
![Tests](https://img.shields.io/badge/tests-266%20unit%20%2B%2024%20e2e-brightgreen)
![WCAG](https://img.shields.io/badge/WCAG%202.2-AA-blue)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Never lose a tax deduction on a late MSME payment.**
45-Day Shield tracks every supplier invoice against the MSMED Act deadline, shows how much tax deduction is at risk under **Section 43B(h)**, works out the Section 16 interest you owe, and tells you **which suppliers to pay first** with the cash you have.

**Live demo:** https://msme-45-day-shield.web.app. Click **Try with sample data** and you get a full dashboard in one click, with no sign-up.
**Full specification:** [docs/SRS.md](docs/SRS.md)

---

## Problem

Since FY 2023-24, **Section 43B(h)** of the Income-tax Act lets a buyer deduct a payment to a **micro or small enterprise** only if it is paid within the MSMED Act time limit: **15 days, or up to 45 days with a written agreement**. If the invoice is still unpaid when the financial year closes, the whole expense is **disallowed** for that year and taxed as profit. On top of that, the buyer owes the supplier **compound interest at 3× the RBI bank rate** (Section 16), and that interest is never deductible (Section 23).

Most Indian businesses track payables in spreadsheets. They don't know which suppliers are covered, when each deadline falls, or how much tax is at stake. When cash is short, they pay the oldest invoices first, and that is often the costliest order.

## Chosen vertical

**Campus & Industries: Build Smarter Ecosystems.** The MSME–buyer payment ecosystem. Faster payments keep MSME suppliers (around 30% of India's GDP) solvent, and protect the buyer's tax position.

## Solution

A privacy-first web app that turns a payables CSV into compliance intelligence:

| Feature                  | What it does                                                                                                                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Compliance dashboard** | Each invoice is classified as Open / Due soon / Overdue / Paid on time / Paid late / Not applicable. KPIs show tax at risk, the deduction already lost, and interest accrued. Charts of deadlines by week and exposure by supplier, each with a table view. |
| **Pay-First Plan**       | Given a cash budget and a horizon, an optimiser picks which invoices to pay (part-payments allowed) to protect the most tax and avoid the most interest. It is compared side by side with paying oldest-first.                                              |
| **Cash forecast**        | Weekly projection of opening balance, receipts, supplier deadlines and shortfalls.                                                                                                                                                                          |
| **Reminder letters**     | Polite, firm or legal-notice letters (citing MSMED Sec 15/16/18 and MSEFC/Samadhaan), ready to copy or print.                                                                                                                                               |
| **43B(h) report**        | Per-financial-year, per-supplier statement of disallowed and recoverable amounts and interest, for Form 3CD clause 22. Exports to CSV or print.                                                                                                             |
| **Import**               | CSV upload with row-level validation errors, a downloadable template, and a manual entry form.                                                                                                                                                              |
| **Settings**             | Tax rate, RBI bank rate, "as of" date (to see your position on any date), and a due-soon window.                                                                                                                                                            |

## How it works: the legal logic

| Rule                  | Implementation                                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Coverage              | Only **Micro/Small**, **manufacturer/service**, Udyam-registered on or before the invoice date. Traders, Medium enterprises and unregistered suppliers are excluded (`coverage.ts`). |
| Deadline (MSMED §15)  | Acceptance date (or delivery date, or invoice date) + 15 days without an agreement, or + min(agreed days, 45) with one (`deadline.ts`).                                              |
| Interest (MSMED §16)  | 3 × bank rate, compounded monthly, from the deadline to the payment date (or the as-of date) (`interest.ts`).                                                                        |
| Disallowance (43B(h)) | Unpaid or paid late **after FY-end**: disallowed, deductible in the year of payment. Overdue but before FY-end: **recoverable** if paid by 31 March (`assess.ts`).                   |
| Tax impact            | Amount × effective tax rate (default 25.168%).                                                                                                                                       |

## Architecture

```mermaid
flowchart LR
  U[User] -->|CSV / form| I[Import: PapaParse + Zod]
  I --> S[(localStorage, versioned + validated)]
  S --> E[Domain engine: coverage, deadline, interest, 43B h]
  E --> D[Dashboard and charts]
  E --> P[Pay-First optimiser]
  E --> F[Cash forecast]
  E --> L[Letters]
  E --> R[FY report]
  subgraph FH[Firebase Hosting: static CDN, strict security headers]
    D & P & F & L & R
  end
```

All computation runs **in the browser**. The domain engine (`src/lib/domain`) is pure TypeScript with no React or I/O, so it is fully unit-testable. The UI (`src/components`) only reads from a single store (`store-provider.tsx`).

## Tech stack

Next.js 16 (App Router, static export) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Zod 4 · PapaParse · Recharts 3 · lucide-react · Vitest 5 + Testing Library · Playwright + axe-core · ESLint (incl. jsx-a11y) · Prettier · GitHub Actions · Firebase Hosting.

## Approach and design decisions

- **The optimiser is a fractional knapsack.** Each rupee paid to invoice _i_ earns `taxRate × [deduction protected] + interest avoided`. Benefits are linear and part-payments are allowed, so sorting by benefit per rupee is **provably optimal**, in O(n log n). The UI shows how much more it protects than oldest-first.
- **Privacy by construction.** There is no backend, so there is no data to leak. The CSP's `connect-src 'self'` stops the page sending data anywhere else.
- **A time-travel "as of" date.** Every calculation takes `asOf` as input and never reads the clock directly. That makes results deterministic, testable and auditable ("what was my position on 31 March?").
- **Explainability.** Each status comes with a plain-English reason and a legal citation.
- **Static export.** Served from a global CDN with immutable hashed assets. Nothing on a server to patch or scale.

## Assumptions

1. The day of acceptance is the delivery date if given, otherwise the invoice date. An optional `acceptanceDate` override covers objection-based deferral.
2. The user declares each supplier's MSE category and type from its Udyam certificate. Only the URN **format** is validated, because there is no public verification API.
3. Traders are **not covered** (July 2021 OM).
4. Medium enterprises and unregistered suppliers are not covered. Registration must exist on or before the invoice date.
5. A late payment within the **same FY** is still deductible that year. If the invoice is unpaid at FY-end after its deadline, it is disallowed. If it is unpaid at FY-end but still within its deadline, it is deductible if paid by the deadline.
6. Partial payments reduce exposure proportionally.
7. Bank rate default is **5.50%** (configurable). Interest = 3 × bank rate, compounded monthly.
8. Effective tax rate default is **25.168%** (configurable).
9. This is decision support, **not legal or tax advice**. A disclaimer is shown in the app.

## Security

See [SECURITY.md](SECURITY.md). In short:

- Strict CSP, HSTS, `X-Frame-Options: DENY`, nosniff, Referrer-Policy, Permissions-Policy and COOP headers.
- Zod validation on every input and on stored data.
- 5 MB / 10,000-row upload limits.
- Protection against CSV formula injection in exports.
- `npm audit` reports 0 vulnerabilities.

## Accessibility

Built to WCAG 2.2 AA:

- **axe-core finds 0 violations** on every route, both empty and with data, checked in CI.
- Skip link, semantic landmarks and headings, labelled inputs with `aria-describedby` errors, `aria-live` status messages, and visible focus.
- Every chart has a table alternative. Validated colour-blind-safe chart colours in light and dark mode.
- Respects reduced motion. Print stylesheets for the plan, letters and report.

## Testing

| Suite                                         | Count                                                    | Command                        |
| --------------------------------------------- | -------------------------------------------------------- | ------------------------------ |
| Unit and component (Vitest)                   | 266 tests, **97.8% lines / 95.4% branches** on `src/lib` | `npm run test:coverage`        |
| End-to-end + accessibility (Playwright + axe) | 24 tests                                                 | `npm run build && npm run e2e` |
| Everything (format, lint, types, unit)        | —                                                        | `npm run check`                |

The tests cover statutory edge cases (day 45 vs day 46, FY-end crossover, partial payments, traders, registration dates) and property tests: the optimiser is never worse than oldest-first and never exceeds the budget. There is also a performance test (10,000 invoices assessed in under 200 ms). CI runs every suite on each push.

## Performance

- Static HTML on a CDN; hashed JS/CSS cached as `immutable` for a year; HTML served `no-cache` so new deploys appear at once.
- Fonts are self-hosted at build time. No third-party requests.
- Memoised date parsing; assessing 10,000 invoices takes under 200 ms.

## Run locally

```bash
git clone https://github.com/vipulnanaware8/45-day-shield.git
cd 45-day-shield
npm ci
npm run dev          # http://localhost:3000
npm run build        # static export to ./out
npm start            # serve ./out locally
npm run deploy       # build + firebase deploy (needs Firebase CLI login)
```

Requires Node.js 20.9 or later.

## Project structure

```
src/
  app/                 routes: /, dashboard, plan, forecast, letters, report, import, settings
                       + error.tsx, not-found.tsx, opengraph-image, robots, sitemap
  components/          UI by feature (dashboard, plan, forecast, letters, report, import, settings, ui)
  lib/domain/          pure legal and finance engine + tests
  lib/services/        CSV, storage, store reducer, exports, sample data + tests
tests/e2e/             Playwright journeys and axe accessibility checks
docs/SRS.md            requirements, diagrams, phase plan
firebase.json          hosting and security headers
```

## Limitations and roadmap

- MSE status is declared by the user. Next: Udyam verification once a public API exists.
- Single user, single device (localStorage). Next: encrypted export/import and an optional team sync.
- Next: Tally/Zoho Books import, email/WhatsApp reminders, a TReDS discounting suggestion, and MSME Form 1 half-yearly return support.

## Disclaimer

45-Day Shield is decision support based on Section 43B(h) of the Income-tax Act, 1961 and Sections 15–16 of the MSMED Act, 2006. It is **not legal or tax advice**. Verify rates and consult your chartered accountant.

## License

[MIT](LICENSE)
