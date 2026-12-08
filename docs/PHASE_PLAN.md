# 45-Day Shield — 6-Hour Phase-wise Build Plan

**Goal:** top-10 on all 6 leaderboard criteria (Problem alignment · Code quality · Security · Efficiency · Testing · Accessibility), plus the High-impact items: working functionality, innovation and real-world usability.

**Golden rules for all 6 hours**
1. Work only on `main`. Never create a branch.
2. Commit at the end of every task (conventional commits). Push and Vercel auto-deploys.
3. Domain logic is pure TypeScript and gets tested *as it is written*.
4. If a phase overruns by more than 15 minutes, drop its **S/C** items, never the tests.
5. Every phase ends with this gate: `npm run lint && npm run typecheck && npm test && npm run build` all green.

---

## Timeline

```mermaid
gantt
  title 45-Day Shield - 6 hour build
  dateFormat HH:mm
  axisFormat %H:%M
  section Foundation
  P0 Setup, Git, CI, Deploy        :p0, 00:00, 25m
  section Core
  P1 Domain engine + unit tests    :p1, after p0, 70m
  P2 Data ingestion + validation   :p2, after p1, 50m
  P3 Dashboard UI                  :p3, after p2, 65m
  section Value
  P4 Pay-First + Forecast + Letters:p4, after p3, 55m
  Submission 1                     :milestone, s1, after p4, 0m
  section Polish
  P5 Hardening - a11y, security, perf, e2e :p5, after p4, 45m
  P6 Docs + final submission       :p6, after p5, 30m
  Submission 2                     :milestone, s2, after p6, 0m
```

| Phase | Clock | Duration | Output | Criteria hit |
|---|---|---|---|---|
| P0 | 0:00–0:25 | 25m | Repo, scaffold, CI, live URL | Code quality, compliance with rules |
| P1 | 0:25–1:35 | 70m | Compliance engine + 60 tests | Problem alignment, Testing, Code quality |
| P2 | 1:35–2:25 | 50m | CSV/form import, validation, sample data | Security, Functionality |
| P3 | 2:25–3:30 | 65m | Dashboard, KPIs, table, charts | Functionality, UI/UX, Accessibility |
| P4 | 3:30–4:25 | 55m | Optimiser, forecast, letters | **Innovation**, Real-world usability |
| ⭐ | ~4:25 | — | **Submission 1** | Leaderboard placement |
| P5 | 4:25–5:10 | 45m | Headers, axe, Playwright, Lighthouse | Security, A11y, Efficiency, Testing |
| P6 | 5:10–5:40 | 30m | README, SECURITY.md, screenshots | Documentation |
| ⭐ | ~5:45 | — | **Submission 2 (final)** | — |
| Buffer | 5:45–6:00 | 15m | Emergency fixes | — |

---

## Phase 0 — Foundation (25 min)
**Objective:** satisfy the rule "Git & GitHub configured before development" and get a live URL immediately.

- [ ] `git init -b main`, then `git config user.name/user.email`
- [ ] `gh repo create 45-day-shield --public --source . --remote origin`
- [ ] Scaffold: `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*"`
- [ ] Turn on TS `strict`. Add Prettier and `eslint-plugin-jsx-a11y`.
- [ ] Install: `zod papaparse date-fns recharts lucide-react` + dev: `vitest @vitest/coverage-v8 @testing-library/react @testing-library/jest-dom jsdom @playwright/test @axe-core/playwright prettier`
- [ ] npm scripts: `lint`, `typecheck`, `test`, `test:coverage`, `e2e`, `format`
- [ ] `.gitignore` (node_modules, .next, coverage, playwright-report, .env*), `.env.example`, `LICENSE` (MIT)
- [ ] `.github/workflows/ci.yml`: install → lint → typecheck → test → build. Add `.github/dependabot.yml`.
- [ ] Folder skeleton: `src/lib/domain`, `src/lib/services`, `src/components`, `src/app`, `tests/e2e`
- [ ] Connect Vercel to the repo and deploy the placeholder page.

**Exit gate:** the live URL opens, CI is green, `git branch -a` shows only `main`.
**Commit:** `chore: scaffold Next.js app with CI and tooling`

---

## Phase 1 — Domain Engine + Unit Tests (70 min) ★ most important
**Objective:** a correct, legally grounded, fully tested core. This alone wins Problem alignment and Testing.

Files in `src/lib/domain/`:
| File | Contents |
|---|---|
| `constants.ts` | `MAX_CREDIT_DAYS = 45`, `NO_AGREEMENT_DAYS = 15`, `INTEREST_MULTIPLIER = 3`, defaults for tax/bank rate, legal citation strings |
| `types.ts` | `Invoice`, `Settings`, `Assessment`, `Status`, `CoverageReason` |
| `schemas.ts` | Zod schemas for Invoice, Settings and CSV row (with coercion), plus the Udyam regex `^UDYAM-[A-Z]{2}-\d{2}-\d{7}$` |
| `dates.ts` | `addDays`, `diffDays`, `fyEnd(date)`, IST-safe date parsing |
| `coverage.ts` | `isCovered()` → `{covered, reason}` |
| `deadline.ts` | `computeDeadline()` |
| `interest.ts` | `section16Interest(principal, from, to, bankRate)` |
| `assess.ts` | `assessInvoice(inv, settings)` → `Assessment`; `assessAll()` |
| `kpis.ts` | `computeKpis(assessments)` |
| `optimizer.ts` | `planPayments(assessments, budget, settings)` + `oldestFirstBaseline()` |
| `forecast.ts` | `forecastCash(opening, inflows, assessments, horizonDays)` |
| `letters.ts` | `buildReminderLetter(tone, supplier, invoices, settings)` |

Must-have test cases (`*.test.ts`, table-driven):
- Coverage: Micro ✓, Small ✓, Medium ✗, None ✗, Trader ✗, bad URN ✗
- Deadline: no agreement → +15; agreed 30 → +30; agreed 60 → capped at +45; acceptanceDate overrides invoiceDate
- Status: paid on day 45 → on time; day 46 → late; unpaid at asOf ≤ 7 days → due soon; overdue
- FY boundary: deadline 31 Mar; deadline 1 Apr; leap year 29 Feb
- Interest: 0 when not overdue; known value check for ₹1,00,000 × 60 days overdue
- Partial payment reduces outstanding and tax at risk
- Optimiser: budget 0 → empty plan; budget ≥ total → pays all covered; beats or equals the baseline; never pays NOT_APPLICABLE first; sum(paid) ≤ budget
- Forecast: detects the shortfall day; no shortfall when there is enough cash
- Performance: `assessAll` on 10,000 generated invoices < 200 ms

**Exit gate:** `npm run test:coverage`, lib coverage ≥ 90 %.
**Commits:** `feat(domain): ...` per module and `test(domain): ...`

---

## Phase 2 — Data Ingestion & State (50 min)
- [ ] `services/csv.ts`: PapaParse with header mode, row → Zod `safeParse`, collect `{valid[], errors[{row, field, message}]}`
- [ ] `services/sanitize.ts`: formula-injection guard (import + export) + tests
- [ ] `services/storage.ts`: versioned localStorage load/save/clear, with try/catch and a schema check on load
- [ ] `data/sample-invoices.ts`: about 40 realistic Pune invoices (mix of Micro/Small/Medium/Trader, paid/late/overdue, values ₹15k–₹12L)
- [ ] `public/template.csv`
- [ ] State: a React context `InvoiceStore` (invoices, settings, actions) with derived `assessments` via `useMemo`
- [ ] Components: `FileDropzone` (keyboard-accessible, 5 MB limit), `ImportErrors` (table with caption), `InvoiceForm` (labels, `aria-describedby` errors)
- [ ] Component tests: upload valid/invalid file, form validation messages

**Exit gate:** load sample → state populated; a bad CSV shows row-level errors.
**Commit:** `feat(import): CSV upload with validation, sanitisation and sample data`

---

## Phase 3 — Dashboard UI (65 min)
Routes (App Router): `/` landing · `/dashboard` · `/plan` · `/forecast` · `/letters` · `/settings`
- [ ] Layout: skip link, header with nav (`aria-current`), `main#main`, footer disclaimer, theme toggle
- [ ] Landing: one-line value prop, a "Why 43B(h) matters" explainer with a ₹ example, and CTAs **Try sample data** and **Upload CSV**
- [ ] `KpiCards` (6 cards, `en-IN` ₹ formatting)
- [ ] `InvoiceTable`: sort, status filter, search, pagination, `StatusBadge` (icon + text + colour), and a "Why?" popover citing the law
- [ ] `SettingsForm`: tax rate, bank rate, due-soon days, as-of date (time travel)
- [ ] Charts (lazy via `next/dynamic`): tax-at-risk by supplier, due-per-week, each with a `<details>` data-table alternative
- [ ] Empty/loading/error states

**Exit gate:** full demo of the dashboard on the live URL, keyboard-only walkthrough OK.
**Commit:** `feat(ui): dashboard with KPIs, invoice table and charts`

---

## Phase 4 — Innovation Features (55 min)
- [ ] `/plan` Pay-First: budget input → ordered plan table (invoice, supplier, deadline, pay amount, ₹ protected) → comparison card "Smart plan protects ₹X vs ₹Y oldest-first (+Z %)" → export CSV
- [ ] `/forecast`: opening balance, quick-add inflows → 30/60/90 toggle → line chart + shortfall alert (`role="alert"`) → link "Fix with Pay-First Plan"
- [ ] `/letters`: Buyer/Supplier toggle, supplier select, tone (Polite / Firm / Legal notice) → letter preview with interest computed → Copy / Print / Download .txt
- [ ] 43B(h) Audit Report (`/dashboard#report` or `/report`): FY selector, per-supplier disallowance, print stylesheet
- [ ] (C) `/api/letter` AI polish — only if ahead of schedule

**⭐ SUBMISSION 1 checklist (~4:25)**
- [ ] CI green, live URL works in incognito, README draft has all the PDF-required headings
- [ ] Repo < 10 MB (`git count-objects -vH`), only `main`
- [ ] Submit the GitHub URL and live URL on Hack2skill

**Commit:** `feat: pay-first optimiser, cash forecast, reminder letters and audit report`

---

## Phase 5 — Hardening (45 min)
**Security**
- [ ] `next.config.ts` headers: CSP (`default-src 'self'`; allow styles/inline as Next requires), HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, `frame-ancestors 'none'`
- [ ] `npm audit --omit=dev` clean. `poweredByHeader: false`.
- [ ] `SECURITY.md` (reporting, data-privacy model, threat list)

**Accessibility**
- [ ] Playwright + axe on every route, expecting 0 violations
- [ ] Focus management on route change, `aria-live` for import results, reduced motion, contrast check

**Testing**
- [ ] E2E happy path: sample → dashboard → plan → letter
- [ ] E2E: bad CSV → errors visible
- [ ] Add e2e to CI (`npx playwright install --with-deps chromium`)

**Efficiency**
- [ ] Lighthouse on the live URL (mobile): Perf ≥ 90, A11y ≥ 95, BP ≥ 95, SEO ≥ 90 → fix the top issues
- [ ] Error boundary (`error.tsx`), `not-found.tsx`, metadata/OG tags

**Commit:** `chore(security|a11y|test): hardening and e2e coverage`

---

## Phase 6 — Documentation & Final Submission (30 min)
- [ ] **README.md** sections: Badges (CI, coverage, license) · Live demo link · Problem · Chosen vertical · Solution · Key features · How it works (legal logic table) · Architecture (Mermaid) · Tech stack · Approach & design decisions · Assumptions (A1–A9) · Security · Accessibility · Testing (how to run + coverage) · Performance · Setup locally · Project structure · Limitations & roadmap · Disclaimer · License
- [ ] 3–4 screenshots as WebP (< 200 KB each) in `docs/screenshots/`
- [ ] Final checks: `git branch -a` shows only main · `git count-objects -vH` < 10 MB · no `.env` committed · live URL in incognito · CI green
- [ ] **Submit attempt 2** on Hack2skill

**Commit:** `docs: complete README, security policy and screenshots`

---

## Folder structure (target)
```
45-day-shield/
├─ .github/workflows/ci.yml
├─ .github/dependabot.yml
├─ docs/ SRS.md · PHASE_PLAN.md · screenshots/
├─ public/ template.csv
├─ src/
│  ├─ app/ (layout, page, dashboard, plan, forecast, letters, settings, api/letter)
│  ├─ components/ (ui, dashboard, import, plan, letters, a11y)
│  ├─ lib/
│  │  ├─ domain/   ← pure logic + *.test.ts
│  │  └─ services/ ← csv, sanitize, storage, export + tests
│  └─ data/sample-invoices.ts
├─ tests/e2e/ *.spec.ts
├─ README.md · SECURITY.md · LICENSE · .env.example
└─ next.config.ts · vitest.config.ts · playwright.config.ts · tsconfig.json
```

## What makes us stand out from 600 teams
1. **A real, recent Indian law** (43B(h), FY24), built on exact legal rules. Almost nobody else will touch this.
2. **₹-quantified impact** on every screen: tax at risk and interest, not just "insights".
3. **A provably optimal Pay-First optimiser**, shown against a baseline. That is clear innovation.
4. **Two-sided:** it serves both the buyer (compliance) and the MSE supplier (recovery).
5. **Privacy-first:** financial data never leaves the browser.
6. **Engineering rigour that is visible in the repo:** CI badge, 90 %+ coverage, axe 0 violations, CSP headers, SECURITY.md.
