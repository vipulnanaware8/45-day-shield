# Security Policy

## Reporting a vulnerability

Please report security issues privately through **GitHub → Security → Report a vulnerability** on this repository. Do not open a public issue. We aim to acknowledge reports within 72 hours.

## Data-privacy model

45-Day Shield has **no app server**. All parsing, legal calculations, plans and letters run in the browser.

- Invoice data is stored only in `localStorage` under the key `45-day-shield:v1`, and the user can delete it at any time (Import → Clear all data).
- No analytics or trackers, and fonts are self-hosted at build time.
- Data goes to Google only on an explicit action: opening a Google Calendar link (that deadline), or pressing **Translate letter** (that letter's text, protected by App Check with reCAPTCHA Enterprise, which may set its own cookies).
- The Content Security Policy limits `connect-src` to this site and the Firebase AI Logic, App Check and reCAPTCHA endpoints.

## Controls

| Threat                                   | Mitigation                                                                                                              |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Malicious CSV (huge file, too many rows) | 5 MB and 10,000-row limits, checked before parsing (`validateCsvFile`)                                                  |
| Malformed or hostile field values        | Every row is validated with Zod schemas; invalid rows are reported, never imported                                      |
| CSV/formula injection in exported files  | Cells starting with `= + - @` or tab/CR are prefixed with `'` (`sanitize.ts`)                                           |
| Tampered or outdated `localStorage`      | Versioned, schema-validated load; invalid data is discarded, not trusted                                                |
| XSS                                      | React escaping, no `dangerouslySetInnerHTML`, strict CSP (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`) |
| AI quota abuse                           | Firebase App Check is required before the translation feature is shown                                                  |
| AI mistakes or prompt injection          | Letter is passed as data; output is shown as text and rejected if any figure changed                                    |
| Clickjacking                             | `frame-ancestors 'none'` and `X-Frame-Options: DENY`                                                                    |
| Downgrade / MIME sniffing                | HSTS (preload), `X-Content-Type-Options: nosniff`, `upgrade-insecure-requests`                                          |
| Unneeded browser features                | `Permissions-Policy` disables camera, microphone, geolocation, payment and more                                         |
| Vulnerable dependencies                  | `npm audit --omit=dev` checked before each release; lint, type-check, tests and e2e run in CI                           |

Headers are set in [`firebase.json`](firebase.json): `frame-ancestors 'none'`, `object-src 'none'`, `base-uri`, `form-action`, `upgrade-insecure-requests`, HSTS, `X-Frame-Options`, nosniff, Referrer-Policy, Permissions-Policy and COOP. The content policy itself is per page: the build ([`scripts/harden-csp.mjs`](scripts/harden-csp.mjs)) inserts a `<meta>` policy into every HTML file, before any script, that allows only that page's own inline scripts by SHA-256 hash. **No page allows `'unsafe-inline'` scripts**, so an injected script cannot run. `style-src` keeps `'unsafe-inline'` for React style attributes, which cannot execute code. A live smoke test checks both layers on every push.

## Supported versions

Only the latest deployment at https://msme-45-day-shield.web.app is supported.

## Dependency monitoring

CI runs `npm audit --omit=dev --audit-level=high` on every push and a weekly scheduled audit (`.github/workflows/dependency-audit.yml`) without opening branches.

## Why `style-src` keeps `'unsafe-inline'`

React renders `style` attributes for charts and progress bars. Inline styles cannot execute code, and every page still blocks inline scripts, so this does not open an XSS path.
