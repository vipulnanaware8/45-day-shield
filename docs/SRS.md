# Software Requirements Specification (SRS)

## 45-Day Shield — MSME Payment Compliance & Cash-Flow Intelligence (Section 43B(h))

| Field             | Value                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| Document version  | 1.0                                                                                              |
| Vertical          | **Industries / Business** — business analytics, workflow automation, intelligent decision-making |
| Product type      | Deployable web application (Next.js, client-side computation)                                    |
| Standard followed | Structure adapted from IEEE 830 / ISO/IEC/IEEE 29148                                             |
| Status            | Baseline for 6-hour build (includes the phase-wise plan in Section 10)                           |

---

## 1. Introduction

### 1.1 Purpose

This SRS defines the functional and non-functional requirements of **45-Day Shield**, a web application that helps Indian businesses comply with **Section 43B(h) of the Income-tax Act, 1961** and **Sections 15–16 of the MSMED Act, 2006**. It also helps Micro & Small Enterprises (MSEs) recover delayed payments. The audience is the development team, evaluators, and business stakeholders.

### 1.2 Problem statement

India has 6+ crore MSMEs, and delayed payments are their #1 working-capital problem. The Government of India estimates that well over ₹10 lakh crore is stuck in delayed payments. To fix this, the Finance Act 2023 inserted **clause (h) in Section 43B**, effective FY 2023-24 (AY 2024-25). For expenses from 1 April 2026 the same rule is **Section 37(2)(g) of the Income-tax Act, 2025**:

> If a buyer does not pay a **registered Micro or Small enterprise** within the time limit in **Section 15 of the MSMED Act**, the buyer **cannot deduct that expense** in the year it was incurred. The deduction is allowed only in the year the payment is actually made.

Section 15 sets the time limit:

- **Written agreement exists:** the agreed credit period, but **never more than 45 days** from the day of acceptance.
- **No written agreement:** **15 days** from the day of acceptance.

Delayed payment also attracts **compound interest with monthly rests at 3× the RBI bank rate** (Section 16). That interest is **never tax-deductible** (Section 23).

**The pain, on both sides:**

| Stakeholder                           | Pain today                                                                                                                                                                                                                                |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Buyer (any business buying from MSEs) | Accounts teams track 45-day deadlines in Excel, or not at all. Disallowances are discovered at the tax audit (Form 3CD, Clause 22), when it is too late. One missed ₹10 lakh invoice can mean about ₹2.5–3.1 lakh of extra tax that year. |
| Supplier (Micro / Small enterprise)   | Waits 90–180 days for payment and doesn't know its legal leverage. Has no simple way to quantify the interest owed or to send a legally grounded reminder.                                                                                |
| CA / Auditor                          | Must manually compute 43B(h) disallowance across hundreds of invoices at year-end.                                                                                                                                                        |

### 1.3 Solution summary

45-Day Shield takes an invoice list (CSV upload or a form) and, entirely in the browser:

1. **Classifies** each supplier for 43B(h) eligibility (Micro/Small ✓; Medium ✗; Trader ✗; Unregistered ✗).
2. **Computes** the legal payment deadline per invoice (15 or ≤45 days from acceptance).
3. **Tracks** live status: `Paid on time`, `Due soon`, `Overdue`, `Paid late`, `Not applicable`.
4. **Quantifies** the ₹ at risk: amount disallowed, extra tax, and Section 16 interest accrued.
5. **Forecasts** the cash position for the next 30/60/90 days and flags shortfall dates.
6. **Optimises** a "Pay-First Plan": given the cash available, which invoices to pay first to protect the most tax deduction and avoid the most interest (proven-optimal greedy / fractional-knapsack algorithm).
7. **Generates** legally grounded payment reminder letters (supplier mode) and an audit-ready 43B(h) disallowance report (buyer/CA mode).

### 1.4 Scope

**In scope (v1):** invoice ingestion, validation, compliance engine, dashboard, cash forecast, payment optimiser, reminder letters, CSV/print export, sample data, local persistence, accessibility, automated tests, CI, public deployment.

**Out of scope (v1):** live Udyam portal verification (there is no public API), bank/ERP integrations (Tally/Zoho), multi-user accounts and a server database, filing on MSME Samadhaan, and legal advice.

### 1.5 Definitions

| Term               | Meaning                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| MSE                | Micro or Small Enterprise under MSMED Act (Medium enterprises are **excluded** from 43B(h))       |
| Udyam / URN        | Udyam Registration Number, format `UDYAM-XX-00-0000000`                                           |
| Day of acceptance  | Date goods/services are delivered (or the date an objection is removed, if raised within 15 days) |
| Appointed day      | Day after the Section 15 deadline; interest runs from this day                                    |
| Bank rate          | RBI bank rate (configurable; Section 16 interest = 3 × bank rate, compounded monthly)             |
| FY                 | Indian financial year, 1 April – 31 March                                                         |
| Disallowance       | Expense not deductible in the current FY under 43B(h)                                             |
| Effective tax rate | Buyer's marginal tax rate (default 25.168% — company under Sec 115BAA; configurable)              |

### 1.6 References

- Income-tax Act 1961, Section 43B(h) (inserted by Finance Act 2023)
- Income-tax Act 2025, Section 37(2)(g) (applies from 1 April 2026)
- MSMED Act 2006, Sections 2(b), 15, 16, 17, 22, 23
- Form 3CD Clause 22 (tax audit reporting of MSE dues)
- Udyam Registration notification S.O. 2119(E), 26 June 2020
- Office Memorandum of 2 July 2021 (retail & wholesale traders on Udyam — benefit limited to priority-sector lending)

---

## 2. Overall Description

### 2.1 Product perspective

A standalone, privacy-first web app. All financial computation runs **client-side**, so invoice data stays in the user's browser unless an opt-in Google feature is used. This removes the biggest adoption barrier for finance teams (data confidentiality) and eliminates server-side data-breach risk.

### 2.2 User classes & personas

| Persona                                                                 | Goal                                               | Key screens                                 |
| ----------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------- |
| **Priya — Accounts Manager, auto-component manufacturer, Pune (Buyer)** | Never lose a deduction; know what to pay this week | Dashboard, Invoices, Pay-First Plan, Report |
| **Rakesh — Owner, micro CNC job shop (Supplier)**                       | Get paid faster; know the interest owed            | Receivables view, Reminder Letter           |
| **CA Meera — Tax auditor**                                              | Year-end 43B(h) disallowance in minutes            | Audit Report export                         |

### 2.3 Operating environment

- Modern browsers (Chrome, Edge, Firefox, Safari — latest 2 versions), desktop and mobile (≥360 px).
- Static export (Next.js `output: "export"`) hosted on **Firebase Hosting** (global CDN, HTTPS, security headers in `firebase.json`), with no server database. Live: https://msme-45-day-shield.web.app

### 2.4 Design & implementation constraints (hackathon rules)

- Public GitHub repo, **< 10 MB**, **exactly one branch (`main`)**.
- Git and GitHub configured **before** development starts.
- Live public deployment link required.
- README must cover: problem, vertical, solution, approach, tech stack, assumptions.
- Maximum 2 submissions.

### 2.5 Assumptions & dependencies

| ID  | Assumption                                                                                                                                                                                                                                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | The day of acceptance = delivery date if provided, else the invoice date. Objection-based deferral is captured as an optional `acceptanceDate` override.                                                                                                                                                                  |
| A2  | Supplier MSE category and type are **declared by the user** (from the supplier's Udyam certificate). The app validates the URN **format** only; there is no public government verification API.                                                                                                                           |
| A3  | Traders (retail/wholesale) are treated as **not covered** by 43B(h), per the July 2021 OM.                                                                                                                                                                                                                                |
| A4  | Medium enterprises and unregistered suppliers are **not covered**. Registration must exist on/before the invoice date.                                                                                                                                                                                                    |
| A5  | An invoice paid after its deadline but **within the same FY** is still deductible in that FY (actual-payment basis). An invoice unpaid at FY-end whose deadline has passed is **disallowed** for that FY. An invoice unpaid at FY-end but **still within** its deadline remains deductible if it is paid by the deadline. |
| A6  | Partial payments reduce exposure proportionally.                                                                                                                                                                                                                                                                          |
| A7  | Bank rate default = **6.25 %** (RBI rate of 4 December 2026; configurable). Interest = 3 × bank rate p.a., compounded monthly.                                                                                                                                                                                            |
| A8  | Effective tax rate default = **25.168 %** (configurable: 31.2 % for firms/LLPs, slab rates for proprietors).                                                                                                                                                                                                              |
| A9  | The output is decision support, **not legal or tax advice**. A disclaimer is shown in the UI.                                                                                                                                                                                                                             |

---

## 3. System Features — Functional Requirements

Priority: **M** = Must (core for Submission 1), **S** = Should (Submission 2), **C** = Could (stretch).

### FR-1 Invoice ingestion

| ID     | Requirement                                                                                                                                                                                               | Priority |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-1.1 | Upload a CSV via drag-and-drop or the file picker. Maximum 5 MB and 10,000 rows.                                                                                                                          | M        |
| FR-1.2 | Required columns: `invoiceNo, supplierName, invoiceDate, amount`. Optional columns: `udyamNo, msmeCategory, enterpriseType, acceptanceDate, agreedCreditDays, hasWrittenAgreement, paidAmount, paidDate`. | M        |
| FR-1.3 | Validate every row with a schema. Show row-level errors (row #, field, reason) without rejecting valid rows.                                                                                              | M        |
| FR-1.4 | Neutralise CSV/formula injection (cells starting with `= + - @ \t \r`) on import **and** export.                                                                                                          | M        |
| FR-1.5 | Add, edit and delete a single invoice via an accessible form.                                                                                                                                             | S        |
| FR-1.6 | One-click "Load sample data" (realistic Pune manufacturing dataset, about 40 invoices).                                                                                                                   | M        |
| FR-1.7 | Download a CSV template.                                                                                                                                                                                  | M        |
| FR-1.8 | Persist data in browser `localStorage`, with a "Clear all data" control.                                                                                                                                  | S        |

### FR-2 Compliance engine (pure, deterministic, 100 % unit-tested)

| ID     | Requirement                                                                                                                                                     | Priority |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-2.1 | `isCovered(supplier, invoiceDate)` → true only for Micro/Small, manufacturer/service, with a valid URN. Returns a reason code otherwise.                        | M        |
| FR-2.2 | `deadline(invoice)` = acceptance + (written agreement ? min(agreedDays, 45) : 15) days.                                                                         | M        |
| FR-2.3 | `status(invoice, asOf)` ∈ {`PAID_ON_TIME`, `PAID_LATE`, `DUE_SOON` (≤7 days), `OPEN`, `OVERDUE`, `NOT_APPLICABLE`}.                                             | M        |
| FR-2.4 | `daysRemaining` / `daysOverdue` relative to a configurable "as of" date.                                                                                        | M        |
| FR-2.5 | `interestAccrued` = P × ((1 + 3·bankRate/12)^months − 1), where months are pro-rated from the appointed day.                                                    | M        |
| FR-2.6 | `taxAtRisk` = outstanding amount × effective tax rate, for covered invoices that are overdue, or whose deadline falls on or before FY-end and which are unpaid. | M        |
| FR-2.7 | FY helper: FY-end for any date (31 March). Projected disallowance if nothing is paid before FY-end.                                                             | M        |
| FR-2.8 | Supports `asOf` time travel (a date picker) for "what-if at year-end" views.                                                                                    | S        |

### FR-3 Dashboard

| ID     | Requirement                                                                                                                                           | Priority |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-3.1 | KPI cards: Total MSE payables · Overdue amount · **Tax at risk (₹)** · Interest accrued · Invoices due in 7 days · Compliance score (% paid on time). | M        |
| FR-3.2 | Invoice table: sortable, filterable by status/supplier, searchable, paginated or virtualised, with colour **and** text/icon status (not colour-only). | M        |
| FR-3.3 | Chart: tax-at-risk by supplier (top 10).                                                                                                              | S        |
| FR-3.4 | Chart: deadline timeline (amounts falling due per week).                                                                                              | S        |
| FR-3.5 | Every chart has an accessible data-table alternative.                                                                                                 | S        |

### FR-4 Cash-flow forecast

| ID     | Requirement                                                                                      | Priority |
| ------ | ------------------------------------------------------------------------------------------------ | -------- |
| FR-4.1 | Inputs: opening cash balance and expected inflows (optional CSV or quick-add list).              | M        |
| FR-4.2 | Daily projected balance for 30 / 60 / 90 days, assuming MSE invoices are paid on their deadline. | M        |
| FR-4.3 | Flag the first shortfall date and the maximum deficit.                                           | M        |
| FR-4.4 | Line chart, with a table alternative.                                                            | S        |

### FR-5 Pay-First Plan (optimiser) — _key innovation_

| ID     | Requirement                                                                                                                                                                                            | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| FR-5.1 | Input: available cash budget B and planning date.                                                                                                                                                      | M        |
| FR-5.2 | Benefit per invoice = taxProtected + interestAvoided + urgency weight (deadline before FY-end).                                                                                                        | M        |
| FR-5.3 | Allocate B with a **greedy-by-benefit-density** algorithm. This is optimal for the fractional case, and partial payments are legally valid. Output an ordered list with the amount to pay per invoice. | M        |
| FR-5.4 | Show "₹ protected by this plan" vs "₹ protected by paying oldest-first" (baseline comparison).                                                                                                         | S        |
| FR-5.5 | Export the plan as CSV / print.                                                                                                                                                                        | S        |

### FR-6 Supplier mode — reminder letters

| ID     | Requirement                                                                                                                                                        | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| FR-6.1 | Toggle between Buyer and Supplier view. Supplier view shows receivables with interest owed.                                                                        | S        |
| FR-6.2 | Generate a reminder letter (polite → firm → legal-notice tone) citing MSMED Sec 15/16 and IT Act 43B(h), with the computed interest and MSME Samadhaan escalation. | M        |
| FR-6.3 | Copy to clipboard / print / download as `.txt`.                                                                                                                    | M        |
| FR-6.4 | Optional translation of a letter with Gemini (Firebase AI Logic + App Check). Hidden if not configured; rejected if any figure changes.                            | C        |

### FR-7 Reports

| ID     | Requirement                                                                                 | Priority |
| ------ | ------------------------------------------------------------------------------------------- | -------- |
| FR-7.1 | 43B(h) Audit Report: per-supplier list of disallowed amounts for the FY, for the tax audit. | S        |
| FR-7.3 | Add deadlines to Google Calendar (per invoice, or all as `.ics`).                           | S        |
| FR-7.2 | Export CSV (injection-safe) and a print-optimised view.                                     | S        |

### FR-8 Settings

| ID     | Requirement                                                          | Priority |
| ------ | -------------------------------------------------------------------- | -------- |
| FR-8.1 | Effective tax rate, bank rate, "due soon" threshold, and as-of date. | M        |
| FR-8.2 | Validate settings (rates 0–100 %, etc.).                             | M        |

---

## 4. Non-Functional Requirements (mapped to the evaluation criteria)

### 4.1 Code quality

| ID      | Requirement                                                                                                               |
| ------- | ------------------------------------------------------------------------------------------------------------------------- |
| NFR-CQ1 | TypeScript `strict: true`, no `any`, no `@ts-ignore`.                                                                     |
| NFR-CQ2 | Layered architecture: `lib/domain` (pure logic, no React) → `lib/services` (parse/export) → `components` → `app` routes.  |
| NFR-CQ3 | ESLint (next + typescript + jsx-a11y) and Prettier. CI fails on lint errors.                                              |
| NFR-CQ4 | Small functions, named constants (no magic numbers like `45`), and JSDoc on public domain functions with legal citations. |
| NFR-CQ5 | Conventional commits, and a meaningful commit history (no single giant commit).                                           |

### 4.2 Security

| ID     | Requirement                                                                                                                                          |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-S1 | All inputs validated with Zod (file, rows, forms, settings).                                                                                         |
| NFR-S2 | CSV-injection sanitisation on import and export.                                                                                                     |
| NFR-S3 | No `dangerouslySetInnerHTML`; React escaping only.                                                                                                   |
| NFR-S4 | Security headers in `firebase.json`: CSP, X-Content-Type-Options, Referrer-Policy, X-Frame-Options/frame-ancestors, Permissions-Policy, HSTS.        |
| NFR-S5 | No secrets in the repo: `.env*` is git-ignored and `.env.example` is provided. Firebase web identifiers are public; App Check protects the AI quota. |
| NFR-S6 | File size/type and row limits (DoS guard).                                                                                                           |
| NFR-S7 | `npm audit` with no high/critical vulnerabilities, checked in CI. `SECURITY.md`.                                                                     |
| NFR-S8 | Privacy: data is processed and stored only in the browser, with a one-click wipe.                                                                    |

### 4.3 Efficiency / performance

| ID     | Requirement                                                                    |
| ------ | ------------------------------------------------------------------------------ |
| NFR-P1 | Lighthouse Performance ≥ 90 (mobile) on the deployed URL.                      |
| NFR-P2 | Compute 10,000 invoices in < 200 ms (benchmark test). Optimiser is O(n log n). |
| NFR-P3 | Memoised derived data (`useMemo`). Charts are lazy-loaded (`next/dynamic`).    |
| NFR-P4 | Initial JS kept small: no heavy UI kits, tree-shaken icons, no moment.js.      |
| NFR-P5 | Static generation for landing/docs pages.                                      |

### 4.4 Testing

| ID     | Requirement                                                                                                                                                                                                                                       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-T1 | Unit tests (Vitest) for every domain function. Coverage ≥ 90 % on `lib/`.                                                                                                                                                                         |
| NFR-T2 | Table-driven legal edge cases: exactly day 45, day 46, no agreement (15 days), agreed 60 → capped at 45, Medium supplier, trader, unregistered, FY boundary (deadline 31 Mar vs 1 Apr), leap year, partial payment, paid late within the same FY. |
| NFR-T3 | Component tests (Testing Library) for the upload, table filter and form validation.                                                                                                                                                               |
| NFR-T4 | E2E (Playwright): load sample → dashboard KPIs → pay-first plan → letter.                                                                                                                                                                         |
| NFR-T5 | Automated accessibility tests (axe-core) on every page, with zero violations.                                                                                                                                                                     |
| NFR-T6 | GitHub Actions CI: lint → typecheck → unit → build → e2e, with a status badge in the README.                                                                                                                                                      |

### 4.5 Accessibility (WCAG 2.2 AA)

| ID     | Requirement                                                                                         |
| ------ | --------------------------------------------------------------------------------------------------- |
| NFR-A1 | Semantic landmarks (`header`, `nav`, `main`, `footer`), a single `h1`, and a logical heading order. |
| NFR-A2 | Full keyboard operation, visible focus rings, and a "Skip to main content" link.                    |
| NFR-A3 | Colour contrast ≥ 4.5:1. Status is never conveyed by colour alone.                                  |
| NFR-A4 | Labelled form fields, with errors linked via `aria-describedby` and announced with `aria-live`.     |
| NFR-A5 | Charts have text/table alternatives. Tables have `<caption>` and `scope`.                           |
| NFR-A6 | Respect `prefers-reduced-motion`. Dark/light theme. Usable at 200 % zoom and 360 px width.          |
| NFR-A7 | `lang="en-IN"`, and Indian number formatting (₹1,23,456) via `Intl.NumberFormat('en-IN')`.          |

### 4.6 Usability & UI/UX

- First value in **under 10 seconds**: the landing page has a "Try with sample data" button.
- Empty states, loading states and error states for every view.
- Plain-language explanations, with a "Why?" tooltip on each status that cites the law.

### 4.7 Documentation

- README: problem, vertical, solution, approach, architecture diagram, tech stack, assumptions, setup, tests, screenshots, live link, limitations, roadmap.
- `docs/SRS.md` (this document), `SECURITY.md`, `LICENSE` (MIT), and `.env.example`.

---

## 5. Data Model

```ts
type MsmeCategory = "MICRO" | "SMALL" | "MEDIUM" | "NONE";
type EnterpriseType = "MANUFACTURER" | "SERVICE" | "TRADER";

interface Invoice {
  id: string; // generated UUID
  invoiceNo: string;
  supplierName: string;
  udyamNo?: string; // UDYAM-XX-00-0000000
  msmeCategory: MsmeCategory;
  enterpriseType: EnterpriseType;
  invoiceDate: string; // ISO yyyy-mm-dd
  acceptanceDate?: string; // defaults to invoiceDate (A1)
  hasWrittenAgreement: boolean;
  agreedCreditDays?: number; // capped at 45
  amount: number; // INR, > 0
  paidAmount: number; // default 0
  paidDate?: string;
}

interface Settings {
  taxRate: number; // 0.25168
  bankRate: number; // 0.055
  dueSoonDays: number; // 7
  asOf: string; // ISO date, default today
}

interface Assessment {
  // derived, never stored
  covered: boolean;
  reason: CoverageReason;
  deadline: string;
  status: Status;
  daysRemaining: number;
  outstanding: number;
  interestAccrued: number;
  taxAtRisk: number;
}
```

---

## 6. Diagrams

### 6.1 System architecture

```mermaid
flowchart LR
  U[User: Buyer / Supplier / CA] -->|CSV / Form| UI[Next.js UI - React components]
  UI --> V[Validation layer - Zod + CSV-injection guard]
  V --> S[(Browser localStorage)]
  V --> D[Domain engine - pure TypeScript]
  D --> C1[Coverage rules 43B h]
  D --> C2[Deadline & status - MSMED Sec 15]
  D --> C3[Interest - Sec 16]
  D --> C4[Tax-at-risk & FY logic]
  D --> C5[Cash forecast]
  D --> C6[Pay-First optimiser]
  D --> UI
  UI --> E[Exports: CSV / Print / Letters]
  subgraph FH[Firebase Hosting - static CDN, security headers]
    UI
  end
```

### 6.2 User flow

```mermaid
flowchart TD
  A[Landing page] --> B{Have data?}
  B -->|No| C[Load sample data]
  B -->|Yes| D[Upload CSV / Add invoice]
  D --> E{Valid rows?}
  E -->|Errors| F[Row-level error report - fix & re-upload]
  F --> D
  E -->|OK| G[Dashboard: KPIs + Invoice table]
  C --> G
  G --> H{Role}
  H -->|Buyer| I[Pay-First Plan - enter budget]
  I --> J[Ordered payment list + Rs protected]
  G --> K[Cash Forecast 30/60/90 days]
  K --> L{Shortfall?}
  L -->|Yes| I
  H -->|Supplier| M[Receivables + interest owed]
  M --> N[Generate reminder letter]
  G --> O[43B h Audit Report - export]
```

### 6.3 Compliance decision logic (per invoice)

```mermaid
flowchart TD
  S[Invoice] --> A{Supplier Micro or Small?}
  A -->|No - Medium/None| NA[NOT_APPLICABLE]
  A -->|Yes| B{Manufacturer or Service?}
  B -->|Trader| NA
  B -->|Yes| C{Valid Udyam no.?}
  C -->|No| NA
  C -->|Yes| D{Written agreement?}
  D -->|Yes| E[Deadline = acceptance + min agreed days, 45]
  D -->|No| F[Deadline = acceptance + 15]
  E --> G{Fully paid?}
  F --> G
  G -->|Yes, on/before deadline| OK[PAID_ON_TIME]
  G -->|Yes, after deadline| PL[PAID_LATE - interest due; deductible in payment year]
  G -->|No / partial| H{asOf > deadline?}
  H -->|Yes| OD[OVERDUE - interest accrues; tax at risk if unpaid at FY-end]
  H -->|No| I{deadline - asOf <= 7?}
  I -->|Yes| DS[DUE_SOON]
  I -->|No| OP[OPEN]
```

### 6.4 Pay-First optimiser

```mermaid
flowchart TD
  A[Budget B, open covered invoices] --> B[For each: benefit = taxProtected + interestAvoided + urgency]
  B --> C[density = benefit / outstanding]
  C --> D[Sort by density desc, tie-break earliest deadline]
  D --> E{B > 0 and invoices left?}
  E -->|Yes| F[pay = min B, outstanding; B -= pay]
  F --> E
  E -->|No| G[Plan + Rs protected vs oldest-first baseline]
```

---

## 7. External Interface Requirements

- **UI:** responsive, keyboard-first, ₹ in Indian grouping, dates in `dd MMM yyyy`.
- **File:** CSV (UTF-8, comma-separated, header row). A template is downloadable.
- **External services (opt-in):** Google Calendar event links and Gemini through Firebase AI Logic.

## 8. Acceptance Criteria (demo script)

1. Open the live URL and click **Try sample data**. The dashboard shows non-zero Tax at Risk within 2 s.
2. Filter **Overdue**. Every row shows days overdue, interest and a "Why?" explanation.
3. Enter a budget of ₹5,00,000 in Pay-First. The plan protects more ₹ than the oldest-first baseline.
4. The forecast shows a shortfall date for the sample cash balance.
5. Generate a firm reminder letter citing Sec 15/16 and 43B(h).
6. Upload a malformed CSV. Row-level errors are shown and the valid rows are imported.
7. Tab through the whole app with no mouse. axe reports 0 violations. Lighthouse A11y is ≥ 95.
8. CI is green, unit coverage on `lib/` is ≥ 90 %, the repo is < 10 MB, and there is one branch.

## 9. Risks & Mitigations

| Risk                               | Mitigation                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| Legal interpretation disputes      | Assumptions are documented (A1–A9), with a disclaimer and configurable parameters.   |
| 6-hour time box                    | Strict MoSCoW priorities. Submission 1 is taken after the Must items.                |
| Deployment failure at the deadline | Deploy in Phase 0 and auto-deploy on every push.                                     |
| Repo > 10 MB                       | No binaries. Screenshots are compressed to JPEG < 200 KB. `node_modules` is ignored. |
| Accidental second branch           | Work directly on `main`. Never run `git checkout -b`.                                |

---

## 10. Phase-wise Implementation Plan (6 hours)

**Goal:** top-10 on all 6 leaderboard criteria (Problem alignment · Code quality · Security · Efficiency · Testing · Accessibility), plus the High-impact items: working functionality, innovation and real-world usability.

**Golden rules for all 6 hours**

1. Work only on `main`. Never create a branch.
2. Commit at the end of every task (conventional commits). Push, then `npm run deploy` publishes to Firebase Hosting.
3. Domain logic is pure TypeScript and gets tested _as it is written_.
4. If a phase overruns by more than 15 minutes, drop its **S/C** items, never the tests.
5. Every phase ends with this gate: `npm run lint && npm run typecheck && npm test && npm run build` all green.

---

### Timeline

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

| Phase  | Clock     | Duration | Output                                   | Criteria hit                             |
| ------ | --------- | -------- | ---------------------------------------- | ---------------------------------------- |
| P0     | 0:00–0:25 | 25m      | Repo, scaffold, CI, live URL             | Code quality, compliance with rules      |
| P1     | 0:25–1:35 | 70m      | Compliance engine + 60 tests             | Problem alignment, Testing, Code quality |
| P2     | 1:35–2:25 | 50m      | CSV/form import, validation, sample data | Security, Functionality                  |
| P3     | 2:25–3:30 | 65m      | Dashboard, KPIs, table, charts           | Functionality, UI/UX, Accessibility      |
| P4     | 3:30–4:25 | 55m      | Optimiser, forecast, letters             | **Innovation**, Real-world usability     |
| ⭐     | ~4:25     | —        | **Submission 1**                         | Leaderboard placement                    |
| P5     | 4:25–5:10 | 45m      | Headers, axe, Playwright, Lighthouse     | Security, A11y, Efficiency, Testing      |
| P6     | 5:10–5:40 | 30m      | README, SECURITY.md, screenshots         | Documentation                            |
| ⭐     | ~5:45     | —        | **Submission 2 (final)**                 | —                                        |
| Buffer | 5:45–6:00 | 15m      | Emergency fixes                          | —                                        |

---

### 10.0 Phase 0 — Foundation (25 min)

**Objective:** satisfy the rule "Git & GitHub configured before development" and get a live URL immediately.

- [x] `git init -b main`, then `git config user.name/user.email`
- [x] `gh repo create 45-day-shield --public --source . --remote origin`
- [x] Scaffold: `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*"`
- [x] Turn on TS `strict`. Add Prettier and `eslint-plugin-jsx-a11y`.
- [x] Install: `zod papaparse date-fns recharts lucide-react` + dev: `vitest @vitest/coverage-v8 @testing-library/react @testing-library/jest-dom jsdom @playwright/test @axe-core/playwright prettier`
- [x] npm scripts: `lint`, `typecheck`, `test`, `test:coverage`, `e2e`, `format`
- [x] `.gitignore` (node_modules, .next, coverage, playwright-report, .env*), `.env.example`, `LICENSE` (MIT)
- [x] `.github/workflows/ci.yml`: install → lint → typecheck → test → build. Add `.github/dependabot.yml`.
- [x] Folder skeleton: `src/lib/domain`, `src/lib/services`, `src/components`, `src/app`, `tests/e2e`
- [x] Deploy the static export to Firebase Hosting (`npm run deploy`) → https://msme-45-day-shield.web.app

**Exit gate:** the live URL opens, CI is green, `git branch -a` shows only `main`.
**Commit:** `chore: scaffold Next.js app with CI and tooling`

---

### 10.1 Phase 1 — Domain Engine + Unit Tests (70 min) ★ most important

**Objective:** a correct, legally grounded, fully tested core. This alone wins Problem alignment and Testing.

Files in `src/lib/domain/`:

| File           | Contents                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `constants.ts` | `MAX_CREDIT_DAYS = 45`, `NO_AGREEMENT_DAYS = 15`, `INTEREST_MULTIPLIER = 3`, defaults for tax/bank rate, legal citation strings |
| `types.ts`     | `Invoice`, `Settings`, `Assessment`, `Status`, `CoverageReason`                                                                 |
| `schemas.ts`   | Zod schemas for Invoice, Settings and CSV row (with coercion), plus the Udyam regex `^UDYAM-[A-Z]{2}-\d{2}-\d{7}$`              |
| `dates.ts`     | `addDays`, `diffDays`, `fyEnd(date)`, IST-safe date parsing                                                                     |
| `coverage.ts`  | `isCovered()` → `{covered, reason}`                                                                                             |
| `deadline.ts`  | `computeDeadline()`                                                                                                             |
| `interest.ts`  | `section16Interest(principal, from, to, bankRate)`                                                                              |
| `assess.ts`    | `assessInvoice(inv, settings)` → `Assessment`; `assessAll()`                                                                    |
| `kpis.ts`      | `computeKpis(assessments)`                                                                                                      |
| `optimizer.ts` | `planPayments(assessments, budget, settings)` + `oldestFirstBaseline()`                                                         |
| `forecast.ts`  | `forecastCash(opening, inflows, assessments, horizonDays)`                                                                      |
| `letters.ts`   | `buildReminderLetter(tone, supplier, invoices, settings)`                                                                       |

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

### 10.2 Phase 2 — Data Ingestion & State (50 min)

- [x] `services/csv.ts`: PapaParse with header mode, row → Zod `safeParse`, collect `{valid[], errors[{row, field, message}]}`
- [x] `services/sanitize.ts`: formula-injection guard (import + export) + tests
- [x] `services/storage.ts`: versioned localStorage load/save/clear, with try/catch and a schema check on load
- [x] `data/sample-invoices.ts`: about 40 realistic Pune invoices (mix of Micro/Small/Medium/Trader, paid/late/overdue, values ₹15k–₹12L)
- [x] `public/template.csv`
- [x] State: a React context `InvoiceStore` (invoices, settings, actions) with derived `assessments` via `useMemo`
- [x] Components: `FileDropzone` (keyboard-accessible, 5 MB limit), `ImportErrors` (table with caption), `InvoiceForm` (labels, `aria-describedby` errors)
- [x] Component tests: upload valid/invalid file, form validation messages

**Exit gate:** load sample → state populated; a bad CSV shows row-level errors.
**Commit:** `feat(import): CSV upload with validation, sanitisation and sample data`

---

### 10.3 Phase 3 — Dashboard UI (65 min)

Routes (App Router): `/` landing · `/dashboard` · `/plan` · `/forecast` · `/letters` · `/settings`

- [x] Layout: skip link, header with nav (`aria-current`), `main#main`, footer disclaimer, theme toggle
- [x] Landing: one-line value prop, a "Why 43B(h) matters" explainer with a ₹ example, and CTAs **Try sample data** and **Upload CSV**
- [x] `KpiCards` (6 cards, `en-IN` ₹ formatting)
- [x] `InvoiceTable`: sort, status filter, search, pagination, `StatusBadge` (icon + text + colour), and a "Why?" popover citing the law
- [x] `SettingsForm`: tax rate, bank rate, due-soon days, as-of date (time travel)
- [x] Charts (lazy via `next/dynamic`): tax-at-risk by supplier, due-per-week, each with a `<details>` data-table alternative
- [x] Empty/loading/error states

**Exit gate:** full demo of the dashboard on the live URL, keyboard-only walkthrough OK.
**Commit:** `feat(ui): dashboard with KPIs, invoice table and charts`

---

### 10.4 Phase 4 — Innovation Features (55 min)

- [x] `/plan` Pay-First: budget input → ordered plan table (invoice, supplier, deadline, pay amount, ₹ protected) → comparison card "Smart plan protects ₹X vs ₹Y oldest-first (+Z %)" → export CSV
- [x] `/forecast`: opening balance, quick-add inflows → 30/60/90 toggle → line chart + shortfall alert (`role="alert"`) → link "Fix with Pay-First Plan"
- [x] `/letters`: Buyer/Supplier toggle, supplier select, tone (Polite / Firm / Legal notice) → letter preview with interest computed → Copy / Print / Download .txt
- [x] 43B(h) Audit Report (`/dashboard#report` or `/report`): FY selector, per-supplier disallowance, print stylesheet
- [x] (C) Gemini letter translation through Firebase AI Logic

**⭐ SUBMISSION 1 checklist (~4:25)**

- [x] CI green, live URL works in incognito, README draft has all the PDF-required headings
- [x] Repo < 10 MB (`git count-objects -vH`), only `main`
- [x] Submit the GitHub URL and live URL on Hack2skill

**Commit:** `feat: pay-first optimiser, cash forecast, reminder letters and audit report`

---

### 10.5 Phase 5 — Hardening (45 min)

**Security**

- [x] `firebase.json` headers: CSP (`default-src 'self'`; allow styles/inline as Next requires), HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, `frame-ancestors 'none'`
- [x] `npm audit --omit=dev` clean. `poweredByHeader: false`.
- [x] `SECURITY.md` (reporting, data-privacy model, threat list)

**Accessibility**

- [x] Playwright + axe on every route, expecting 0 violations
- [x] Focus management on route change, `aria-live` for import results, reduced motion, contrast check

**Testing**

- [x] E2E happy path: sample → dashboard → plan → letter
- [x] E2E: bad CSV → errors visible
- [x] Add e2e to CI (`npx playwright install --with-deps chromium`)

**Efficiency**

- [x] Lighthouse on the live URL (mobile): Perf ≥ 90, A11y ≥ 95, BP ≥ 95, SEO ≥ 90 → fix the top issues
- [x] Error boundary (`error.tsx`), `not-found.tsx`, metadata/OG tags

**Commit:** `chore(security|a11y|test): hardening and e2e coverage`

---

### 10.6 Phase 6 — Documentation & Final Submission (30 min)

- [x] **README.md** sections: Badges (CI, coverage, license) · Live demo link · Problem · Chosen vertical · Solution · Key features · How it works (legal logic table) · Architecture (Mermaid) · Tech stack · Approach & design decisions · Assumptions (A1–A9) · Security · Accessibility · Testing (how to run + coverage) · Performance · Setup locally · Project structure · Limitations & roadmap · Disclaimer · License
- [x] 3–4 screenshots as JPEG (< 200 KB each) in `docs/screenshots/`
- [x] Final checks: `git branch -a` shows only main · `git count-objects -vH` < 10 MB · no `.env` committed · live URL in incognito · CI green
- [x] **Submit attempt 2** on Hack2skill

**Commit:** `docs: complete README, security policy and screenshots`

---

### Folder structure (target)

```
45-day-shield/
├─ .github/workflows/ci.yml
├─ .github/dependabot.yml
├─ docs/ SRS.md · screenshots/
├─ public/ template.csv
├─ src/
│  ├─ app/ (layout, page, dashboard, plan, forecast, letters, settings, import, report)
│  ├─ components/ (ui, dashboard, import, plan, letters, a11y)
│  ├─ lib/
│  │  ├─ domain/   ← pure logic + *.test.ts
│  │  └─ services/ ← csv, sanitize, storage, export + tests
│  └─ data/sample-invoices.ts
├─ tests/e2e/ *.spec.ts
├─ README.md · SECURITY.md · LICENSE · .env.example
└─ next.config.ts · vitest.config.ts · playwright.config.ts · tsconfig.json
```

### What makes us stand out from 600 teams

1. **A real, recent Indian law** (43B(h), FY24), built on exact legal rules. Almost nobody else will touch this.
2. **₹-quantified impact** on every screen: tax at risk and interest, not just "insights".
3. **A provably optimal Pay-First optimiser**, shown against a baseline. That is clear innovation.
4. **Two-sided:** it serves both the buyer (compliance) and the MSE supplier (recovery).
5. **Privacy-first:** financial data stays in the browser unless the user opts in to a Google feature.
6. **Engineering rigour that is visible in the repo:** CI badge, 90 %+ coverage, axe 0 violations, CSP headers, SECURITY.md.
