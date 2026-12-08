# 45-Day Shield

[![CI](https://github.com/vipulnanaware8/45-day-shield/actions/workflows/ci.yml/badge.svg)](https://github.com/vipulnanaware8/45-day-shield/actions/workflows/ci.yml)
![Coverage](https://img.shields.io/badge/coverage-97.7%25-brightgreen)
![Tests](https://img.shields.io/badge/tests-unit%20%2B%20e2e%20on%203%20browsers-brightgreen)
![WCAG](https://img.shields.io/badge/WCAG%202.2-AA-blue)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Never lose a tax deduction on a late MSME payment.**
45-Day Shield tracks every supplier invoice against the MSMED Act deadline, shows how much tax deduction is at risk under **Section 43B(h)** (now Section 37(2)(g) of the Income-tax Act 2025), works out the Section 16 interest you owe, and tells you **which suppliers to pay first** with the cash you have.

**Live demo:** https://msme-45-day-shield.web.app. Click **Try with sample data** and you get a full dashboard in one click, with no sign-up.
**Full specification:** [docs/SRS.md](docs/SRS.md)

---

![Demo: sample data, dashboard, Pay-First Plan and 43B(h) report](docs/screenshots/demo.gif)

![Compliance dashboard with sample data](docs/screenshots/dashboard.jpg)

| Pay-First Plan                                                                    | Cash forecast                                                               |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| ![Pay-First Plan compared with oldest-first](docs/screenshots/pay-first-plan.jpg) | ![Cash forecast with shortfall warning](docs/screenshots/cash-forecast.jpg) |

## Problem

Since FY 2023-24, **Section 43B(h)** of the Income-tax Act lets a buyer deduct a payment to a **micro or small enterprise** only if it is paid within the MSMED Act time limit: **15 days, or up to 45 days with a written agreement**. If the invoice is still unpaid when the financial year closes, the whole expense is **disallowed** for that year and taxed as profit. On top of that, the buyer owes the supplier **compound interest at 3× the RBI bank rate** (Section 16), and that interest is never deductible (Section 23).

Most Indian businesses track payables in spreadsheets. They don't know which suppliers are covered, when each deadline falls, or how much tax is at stake. When cash is short, they pay the oldest invoices first, and that is often the costliest order.

From 1 April 2026 the **Income-tax Act 2025** replaces the 1961 Act and the same rule is numbered **Section 37(2)(g)**. The app cites whichever Act applies to each invoice's date.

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
| **43B(h) report**        | Per-financial-year, per-supplier statement of disallowed and recoverable amounts and interest, for the tax audit. Exports to CSV or print.                                                                                                                  |
| **Act on it**            | Mark an invoice paid or delete it, with undo.                                                                                                                                                                                                               |
| **Import**               | **Tally XML** (Day Book / Purchase Register) or CSV upload with row-level validation errors, a downloadable template, and a manual entry form.                                                                                                              |
| **Settings**             | Tax rate, RBI bank rate, "as of" date (to see your position on any date), and a due-soon window.                                                                                                                                                            |

## Impact

Worked example with the built-in sample data (43 invoices from 12 Pune suppliers), as of 1 March 2026, with a **₹5,00,000** budget for the next 30 days:

| Strategy                                     | Tax deduction protected | Total benefit (tax + Sec 16 interest avoided) |
| -------------------------------------------- | ----------------------- | --------------------------------------------- |
| Pay oldest invoices first (typical practice) | ₹12,584                 | ₹21,852                                       |
| **Pay-First Plan**                           | **₹1,25,840**           | **₹1,34,570 (6.2× more)**                     |

The same cash protects about **₹1.1 lakh more**, because the optimiser pays invoices whose deduction is still recoverable before 31 March, instead of ones that are already lost.

- **Buyers (any business that buys from MSEs):** see their 43B(h) exposure before the year closes, not at the tax audit.
- **MSE suppliers:** get paid on time, and can send letters that cite the law (MSMED Act Sec 15, 16, 18).
- **Chartered accountants:** get a per-supplier, per-year statement for Form 3CD clause 22.

**MSE suppliers can use it too:** import receivables with the customer as the party, and the Letters page drafts polite, firm or legal reminders citing MSMED Act Sections 15, 16 and 18.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for layers, data flow and design decisions.

## Google services

| Service                                       | Use                                                                                                                                                        | Data sent                                      |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Firebase Hosting**                          | Global CDN, HTTPS and security headers                                                                                                                     | None                                           |
| **Google Calendar**                           | One click adds a payment deadline; all upcoming deadlines export as `.ics` for import                                                                      | Only the event you choose to add               |
| **Gemini via Firebase AI Logic** (opt-in)     | Translates a reminder letter into Hindi, Marathi, Gujarati or Tamil. A translation that changes any amount, date, invoice number or percentage is rejected | The letter text, only when you press Translate |
| **Firebase App Check + reCAPTCHA Enterprise** | Stops other sites using the Gemini quota                                                                                                                   | reCAPTCHA signals, only with translation       |

Translation appears only in a build configured with the values in [.env.example](.env.example).

## How it works: the legal logic

| Rule                 | Implementation                                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Coverage             | Only **Micro/Small**, **manufacturer/service**, Udyam-registered on or before the invoice date. Traders, Medium enterprises and unregistered suppliers are excluded (`coverage.ts`). |
| Deadline (MSMED §15) | Acceptance date (or delivery date, or invoice date) + 15 days without an agreement, or + min(agreed days, 45) with one (`deadline.ts`).                                              |
| Interest (MSMED §16) | 3 × bank rate, compounded monthly, from the deadline to the payment date (or the as-of date) (`interest.ts`).                                                                        |
| Disallowance         | Unpaid or paid late **after FY-end**: disallowed, deductible in the year of payment. Overdue but before FY-end: **recoverable** if paid by 31 March (`assess.ts`).                   |
| Tax impact           | Amount × effective tax rate (default 25.168%).                                                                                                                                       |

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
  D -.->|opt-in| GC[Google Calendar]
  L -.->|opt-in| G[Gemini: Firebase AI Logic + App Check]
  subgraph FH[Firebase Hosting: static CDN, strict security headers]
    D & P & F & L & R
  end
```

All computation runs **in the browser**. The domain engine (`src/lib/domain`) is pure TypeScript with no React or I/O, so it is fully unit-testable. The UI (`src/components`) only reads from a single store (`store-provider.tsx`).

## Tech stack

Next.js 16 (App Router, static export) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Zod 4 · PapaParse · Recharts 3 · lucide-react · Vitest 5 + Testing Library · Playwright + axe-core · ESLint (incl. jsx-a11y) · Prettier · GitHub Actions · Firebase Hosting, AI Logic and App Check.

## Approach and design decisions

- **The optimiser is a fractional knapsack.** Each rupee paid to invoice _i_ earns `taxRate × [deduction protected] + interest avoided`. Benefits are linear and part-payments are allowed, so sorting by benefit per rupee is **provably optimal**, in O(n log n). The UI shows how much more it protects than oldest-first.
- **Privacy by construction.** There is no app server, so there is no data to leak. The CSP limits connections to this site and the Google endpoints used by the opt-in translation.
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
7. Bank rate default is **6.25%**, the RBI rate set on 4 December 2026 (configurable). Interest = 3 × bank rate, compounded monthly. One rate is applied to the whole delay; historical rate changes are not split.
8. Effective tax rate default is **25.168%** (configurable).
9. This is decision support, **not legal or tax advice**. A disclaimer is shown in the app.

## Security

See [SECURITY.md](SECURITY.md). In short:

- CSP with a per-page SHA-256 allow-list for inline scripts, HSTS, `X-Frame-Options: DENY`, nosniff, Referrer-Policy, Permissions-Policy and COOP headers.
- Zod validation on every input and on stored data.
- 5 MB / 10,000-row upload limits.
- Protection against CSV formula injection in exports.
- `npm audit --omit=dev` runs in CI on every push (fails on high-severity issues).

## Accessibility

- Windows High Contrast (forced colours) support keeps focus outlines, borders and chart bars visible.

Built to WCAG 2.2 AA:

- **axe-core finds 0 violations** on every route, empty and with data, including dark mode at 360px, checked in CI.
- Skip link, semantic landmarks and headings, labelled inputs with `aria-describedby` errors, `aria-live` status messages, and visible focus.
- Every chart has a table alternative. Validated colour-blind-safe chart colours in light and dark mode.
- Respects reduced motion. Print stylesheets for the plan, letters and report.

## Testing

| Suite                                         | Count                                                                                                                            | Command                        |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Unit and component (Vitest)                   | 380 tests, **97.7% lines / 93.5% branches** on `src/lib` and `src/components`                                                    | `npm run test:coverage`        |
| End-to-end + accessibility (Playwright + axe) | 37 tests on desktop Chrome, Firefox and mobile (Pixel 7), including CSP enforcement, 360px dark mode and a live-site smoke suite | `npm run build && npm run e2e` |
| Everything (format, lint, types, unit)        | —                                                                                                                                | `npm run check`                |

The tests cover statutory edge cases (day 45 vs day 46, FY-end crossover, partial payments, traders, registration dates) and property tests: the optimiser is never worse than oldest-first and never exceeds the budget. There is also a performance test (10,000 invoices assessed in under 200 ms). CI runs every suite on each push.

## Performance

- Static HTML on a CDN; hashed JS/CSS cached as `immutable` for a year; HTML served `no-cache` so new deploys appear at once.
- Fonts are self-hosted at build time. Charts and the Firebase SDK load only when needed.
- Memoised date parsing; assessing 10,000 invoices takes under 200 ms.
- Lighthouse (mobile, live site, several runs): Performance **90–99**, Accessibility **100**, Best Practices **96**, SEO **100**, LCP 1.4–2.2 s, CLS under 0.1.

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
  lib/services/        CSV, storage, store reducer, exports, calendar, Gemini, sample data + tests
scripts/               static server and post-build CSP hashing
tests/e2e/             Playwright journeys and axe accessibility checks
docs/SRS.md            requirements, diagrams, phase plan
firebase.json          hosting and security headers
```

## Limitations and roadmap

- MSE status is declared by the user. Next: Udyam verification once a public API exists.
- Single user, single device (localStorage). Next: encrypted export/import and an optional team sync.
- Next: Zoho Books API import, email/WhatsApp reminders, a TReDS discounting suggestion, and MSME Form 1 half-yearly return support.

## Disclaimer

45-Day Shield is decision support based on Section 43B(h) of the Income-tax Act, 1961 (Section 37(2)(g) of the Income-tax Act, 2025) and Sections 15–16 of the MSMED Act, 2006. It is **not legal or tax advice**. Verify rates and consult your chartered accountant.

## License

[MIT](LICENSE)
