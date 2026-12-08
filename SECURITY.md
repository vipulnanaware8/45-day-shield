# Security Policy

## Reporting a vulnerability

Please report security issues privately through **GitHub → Security → Report a vulnerability** on this repository. Do not open a public issue. We aim to acknowledge reports within 72 hours.

## Data-privacy model

45-Day Shield has **no backend**. All parsing, legal calculations, plans and letters run in the browser.

- Invoice data never leaves the device. It is stored only in `localStorage` under the key `45-day-shield:v1`, and the user can delete it at any time (Settings → Clear all data).
- No analytics, cookies, trackers, third-party scripts or remote fonts (fonts are self-hosted at build time).
- The Content Security Policy sets `connect-src 'self'`, so the page cannot send data to any other origin.

## Controls

| Threat                                   | Mitigation                                                                                                              |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Malicious CSV (huge file, too many rows) | 5 MB and 10,000-row limits, checked before parsing (`validateCsvFile`)                                                  |
| Malformed or hostile field values        | Every row is validated with Zod schemas; invalid rows are reported, never imported                                      |
| CSV/formula injection in exported files  | Cells starting with `= + - @` or tab/CR are prefixed with `'` (`sanitize.ts`)                                           |
| Tampered or outdated `localStorage`      | Versioned, schema-validated load; invalid data is discarded, not trusted                                                |
| XSS                                      | React escaping, no `dangerouslySetInnerHTML`, strict CSP (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`) |
| Clickjacking                             | `frame-ancestors 'none'` and `X-Frame-Options: DENY`                                                                    |
| Downgrade / MIME sniffing                | HSTS (preload), `X-Content-Type-Options: nosniff`, `upgrade-insecure-requests`                                          |
| Unneeded browser features                | `Permissions-Policy` disables camera, microphone, geolocation, payment and more                                         |
| Vulnerable dependencies                  | `npm audit --omit=dev` checked before each release; lint, type-check, tests and e2e run in CI                           |

Headers are set in [`firebase.json`](firebase.json). `script-src 'unsafe-inline'` is required by Next.js static-export hydration scripts; a nonce-based CSP needs a server and is out of scope for a static deployment.

## Supported versions

Only the latest deployment at https://msme-45-day-shield.web.app is supported.
