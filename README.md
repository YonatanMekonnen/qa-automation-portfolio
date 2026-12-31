# QA Automation Portfolio: web, mobile, API, performance and security

[![CI](https://github.com/YonatanMekonnen/qa-automation-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/YonatanMekonnen/qa-automation-portfolio/actions/workflows/ci.yml)
[![Mobile](https://github.com/YonatanMekonnen/qa-automation-portfolio/actions/workflows/mobile.yml/badge.svg)](https://github.com/YonatanMekonnen/qa-automation-portfolio/actions/workflows/mobile.yml)

One repository that tests one product from the interface down to the API, the way a QA engineer owns quality
across a release: automated web, mobile and API suites, a load test, a baseline security scan, accessibility
checks, a CI pipeline that runs all of it, and a worked bug report.

The product under test is **Hive Shop**, a small honey storefront in [`app/`](app/) built for this repo as a
safe, self-contained target. It runs locally and in CI, so load and security scans never hit someone else's system.
It contains one **defect left in on purpose** ([BUG-001](docs/bug-reports/BUG-001-cart-quantity-exceeds-stock.md))
to show how a known bug is found, reported and tracked.

<p>
  <img src="docs/images/storefront.png" alt="Hive Shop catalogue on desktop" width="68%" />
  <img src="docs/images/storefront-mobile.png" alt="Hive Shop catalogue on a Pixel 7" width="26%" />
</p>

## What is covered

| Area | Tooling | Where | What it shows |
| --- | --- | --- | --- |
| Web UI | Playwright + TypeScript, Page Object Model | [`tests/web`](tests/web) | Sign-in, catalogue, search, cart, checkout; Chromium and Firefox |
| Mobile web | Playwright device emulation | same specs, tag `@mobile` | Pixel 7 (Chrome) and iPhone 14 (WebKit) |
| Web UI, second stack | **Selenium WebDriver** + Python + pytest, Page Object Model | [`selenium`](selenium) | The same journeys on Chrome, Firefox and Chrome mobile emulation, with pytest-html reports |
| Mobile on Android | **Appium** (UiAutomator2) driving the Selenium suite | [`selenium`](selenium), [`mobile`](mobile) | Real Chrome on an Android emulator or a USB phone |
| Mobile on Android | **Maestro** | [`mobile/maestro`](mobile/maestro) | Search and full checkout in Chrome on an Android emulator or a real phone |
| API | Playwright `request` + Ajv JSON Schema | [`tests/api`](tests/api) | Contract, negative and boundary tests, auth, IDOR and header checks |
| API collection | **Postman + Newman** | [`postman`](postman) | 14 requests, 53 assertions, chained with collection variables |
| Accessibility | axe-core | [`tests/web/accessibility.spec.ts`](tests/web/accessibility.spec.ts) | WCAG 2.1 A/AA rules and a keyboard-only sign-in |
| Performance | **k6** | [`perf/k6`](perf/k6) | Smoke on every push; 25-user load test nightly with p95/p99 and error-rate thresholds |
| Security | **OWASP ZAP** baseline | [`security/zap`](security/zap) | Passive scan; missing CSP, clickjacking or MIME headers fail the build |
| CI/CD | **GitHub Actions** | [`.github/workflows`](.github/workflows) | Parallel jobs, browser matrix, reports uploaded as artifacts |
| Bug reporting | Markdown + issue template | [`docs/bug-reports`](docs/bug-reports) | Steps, expected vs actual, evidence, impact, suggested fix |
| Test strategy | | [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md) | Risks, levels, techniques, entry and exit criteria |

## Pipeline

```mermaid
flowchart LR
  push([push / PR / nightly]) --> static[Type check]
  static --> api[API: Playwright + Newman]
  static --> web[Playwright web: Chromium, Firefox, Pixel 7, iPhone 14]
  static --> sel[Selenium: Chrome, Firefox, mobile emulation]
  api --> perf[k6 smoke, nightly load]
  api --> zap[OWASP ZAP baseline]
  manual([weekly / on demand]) --> mobile[Maestro on Android emulator]
  manual --> appium[Selenium + Appium on Android emulator]
```

Every job uploads its reports (Playwright HTML and JUnit, pytest-html, Newman JUnit, k6 summary, ZAP HTML/JSON) as build artifacts.

## Run it locally

Requirements: Node.js 20+. Optional: [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/),
[Maestro](https://maestro.mobile.dev), Docker (for ZAP).

```bash
npm ci
npx playwright install            # browsers for the web suites

npm test                          # every Playwright project (starts the app for you)
npm run test:api                  # API only
npm run test:web                  # desktop Chromium only
npm run test:mobile-web           # Pixel 7 + iPhone 14 emulation
npm run report                    # open the HTML report
```

The Selenium suite (Python 3.10+) is described in [`selenium/README.md`](selenium/README.md):

```bash
pip install -r selenium/requirements.txt
npm start &                       # the app under test
cd selenium && pytest --target=chrome
```

The other suites need the app running too:

```bash
npm start                         # http://localhost:3000

npm run test:postman              # Newman
k6 run perf/k6/smoke.js           # k6 smoke
k6 run perf/k6/load.js            # k6 load (about 2 minutes)
docker run --rm --network host -v "$PWD/security/zap:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://localhost:3000 -c rules.tsv -I -r zap-report.html
```

### Mobile flows on a real Android phone

Connect the phone over USB with developer mode on, keep it on the same Wi-Fi as your computer, then:

```bash
npm start
maestro test -e APP_URL=http://<your-computer-ip>:3000 mobile/maestro
```

On the emulator in CI the app is reached at `http://10.0.2.2:3000`, the emulator's address for the host machine.

## Project layout

```
app/                 Hive Shop: Express API + vanilla JS storefront (the system under test)
tests/api/           API specs        tests/web/          UI specs + page objects
tests/fixtures/      test data, API client, JSON schemas
selenium/            Selenium + Appium suite in Python (pytest, page objects)
postman/             Postman collection and environment
mobile/              Maestro flows and emulator scripts for Maestro and Appium
perf/k6/             k6 smoke and load scripts
security/zap/        ZAP baseline rule overrides
docs/                test strategy and bug reports
.github/workflows/   CI and mobile pipelines
```

## Design choices

- **Deterministic data.** The app keeps state in memory and every test resets it first, so tests never depend on
  each other or on run order.
- **Stable selectors.** UI tests use `data-testid` attributes and page objects, so a design change touches one file.
- **Known bugs stay visible.** BUG-001 is asserted with `test.fail()` and a linked report: the pipeline stays green,
  and the day the bug is fixed the test turns red until the marker is removed.
- **Safe scanning.** ZAP runs in passive baseline mode and k6 targets the local app only.

## Author

**Yonatan Mekonnen**, ISTQB Certified Tester (Foundation; Advanced Level Test Automation Engineer).
[LinkedIn](https://www.linkedin.com/in/Yonatan-mekonnen)

Released under the [MIT License](LICENSE).
