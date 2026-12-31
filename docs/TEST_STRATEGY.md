# Test strategy: Hive Shop

## Scope
Hive Shop is a small storefront (catalogue, sign-in, cart, checkout) with a JSON API. This strategy covers
functional, API, cross-browser, mobile, accessibility, performance and baseline security testing.
Payments and real delivery are out of scope (the app has none).

## Risk-based priorities
| Risk | Why it matters | Covered by |
| --- | --- | --- |
| Checkout total is wrong | Direct money impact | API cart and order tests, web end-to-end test, Postman checks |
| Overselling stock | Orders that cannot be fulfilled | Stock boundary tests, BUG-001 |
| One user sees another user's data | Privacy and trust | IDOR test on orders, cart isolation test |
| Sign-in leaks which emails exist | Account enumeration | Same error message for wrong password and unknown email |
| Script injection through search | XSS | Web test that renders a script payload as text, API injection inputs |
| Slow catalogue under load | Lost sales at peak | k6 thresholds on p95 and error rate |
| Missing security headers | Clickjacking, MIME sniffing | Header tests, ZAP baseline with FAIL rules |
| Layout breaks on phones | Most shoppers are on mobile | Playwright Pixel 7 and iPhone 14 projects, Maestro flows on Android |

## Test levels and tools
| Level | Tool | Runs |
| --- | --- | --- |
| API contract and negative tests | Playwright `request` + Ajv JSON Schema | Every push |
| API collection | Postman + Newman | Every push |
| Web UI (Page Object Model) | Playwright: Chromium, Firefox | Every push |
| Mobile web | Playwright device emulation (Pixel 7, iPhone 14 on WebKit) | Every push |
| Web UI, second stack | Selenium WebDriver + pytest: Chrome, Firefox, Chrome mobile emulation | Every push |
| Mobile on Android | Appium (Selenium suite) and Maestro on an emulator, or a real device on the same network | Weekly and on demand |
| Accessibility | axe-core (WCAG 2.1 A/AA rules) and a keyboard-only test | Every push |
| Performance | k6 smoke (1 user) on every push, load (25 users) nightly | CI |
| Security | OWASP ZAP baseline (passive) | Every push |

## Test design techniques
- Boundary values: free-shipping threshold at $50.00, stock limits, quantity 0 and negative.
- Equivalence partitions: valid, wrong-password, unknown and locked accounts.
- Error guessing: malformed JSON, oversized bodies, HTML and SQL-like search input, forged tokens.
- State transitions: signed out → signed in → signed out, cart → order → empty cart.

## Test data
The app keeps data in memory. Every test starts with `POST /api/test/reset`, which restores the seeded catalogue
and demo users. The reset route is disabled when `NODE_ENV=production`.

## Entry and exit criteria
- Entry: the app builds and `/health` responds.
- Exit for a release: all suites green, no ZAP FAIL rules, k6 thresholds met, open bugs triaged
  (known bugs are tracked with `test.fail()` and a linked report, never silently skipped).

## Defect reporting
Bugs follow the template in `.github/ISSUE_TEMPLATE/bug_report.md`. See `docs/bug-reports/BUG-001-…` for a full example.
