# Selenium suite (Python, pytest)

The same Hive Shop journeys as the Playwright suite, written with **Selenium WebDriver** and **Appium** in Python.
One set of page objects runs on four targets:

| Target | What runs | Command |
| --- | --- | --- |
| `chrome` | Desktop Chrome | `pytest --target=chrome` |
| `firefox` | Desktop Firefox | `pytest --target=firefox` |
| `chrome-mobile` | Chrome with Pixel 7 emulation, tests marked `mobile` | `pytest --target=chrome-mobile` |
| `android` | Real Chrome on an Android emulator or phone, through Appium (UiAutomator2) | `pytest --target=android --base-url=http://10.0.2.2:3000 --api-url=http://localhost:3000` |

## Run it

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
npm start --prefix ..            # the app under test, http://localhost:3000
pytest                           # desktop Chrome; add --headed to watch
pytest --html=../reports/selenium/report.html --self-contained-html
```

Selenium Manager downloads the matching ChromeDriver or GeckoDriver for you.

### On Android with Appium

```bash
npm install -g appium@2 && appium driver install uiautomator2
appium --allow-insecure=uiautomator2:chromedriver_autodownload
# emulator: the host machine is 10.0.2.2. Real phone on the same Wi-Fi: use your computer's IP.
pytest --target=android --base-url=http://10.0.2.2:3000 --api-url=http://localhost:3000
```

## How it is built

- **Page Object Model** in [`pages/`](pages): tests read as user steps; locators live in one place and use `data-testid`.
- **Explicit waits only.** `BasePage` wraps `WebDriverWait`; there is no `time.sleep` anywhere. Reads retry when the
  page re-renders (stale elements).
- **Fast setup through the API.** The `signed_in` fixture gets a token over HTTP and stores it in the browser, so
  only the sign-in tests use the sign-in form.
- **Clean data.** An autouse fixture resets the demo store before every test.
- **Evidence on failure.** A screenshot of every failed test is saved and linked in the pytest-html report.
- **Known bug tracked, not hidden.** `test_cart_refuses_quantity_above_stock` is `xfail(strict=True)` for
  [BUG-001](../docs/bug-reports/BUG-001-cart-quantity-exceeds-stock.md): when the bug is fixed the test turns red until the marker is removed.
