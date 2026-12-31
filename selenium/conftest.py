"""Driver setup for the Selenium suite.

One set of page objects and tests runs on four targets:
  --target=chrome          desktop Chrome (default)
  --target=firefox         desktop Firefox
  --target=chrome-mobile   Chrome with Pixel 7 mobile emulation
  --target=android         real Chrome on an Android emulator or device, driven by Appium (UiAutomator2)
"""
import os
from pathlib import Path

import pytest
from selenium import webdriver

from utils.api import ShopApi

REPORTS = Path(__file__).parent.parent / "reports" / "selenium"
MOBILE_TARGETS = {"chrome-mobile", "android"}


def pytest_addoption(parser):
    parser.addoption("--target", default=os.getenv("TARGET", "chrome"),
                     choices=["chrome", "firefox", "chrome-mobile", "android"])
    parser.addoption("--base-url", default=os.getenv("BASE_URL", "http://localhost:3000"),
                     help="URL the browser opens. Use http://10.0.2.2:3000 for the Android emulator.")
    parser.addoption("--api-url", default=os.getenv("API_URL"),
                     help="URL the test runner uses to reset data. Defaults to --base-url.")
    parser.addoption("--appium-url", default=os.getenv("APPIUM_URL", "http://127.0.0.1:4723"))
    parser.addoption("--headed", action="store_true", help="Show the desktop browser window.")


def pytest_collection_modifyitems(config, items):
    """On phone targets, run only tests marked @pytest.mark.mobile."""
    if config.getoption("--target") not in MOBILE_TARGETS:
        return
    skip = pytest.mark.skip(reason="desktop-only test")
    for item in items:
        if "mobile" not in item.keywords:
            item.add_marker(skip)


@pytest.fixture(scope="session")
def target(pytestconfig) -> str:
    return pytestconfig.getoption("--target")


@pytest.fixture(scope="session")
def base_url(pytestconfig) -> str:
    return pytestconfig.getoption("--base-url").rstrip("/")


@pytest.fixture(scope="session")
def api(pytestconfig, base_url) -> ShopApi:
    return ShopApi(pytestconfig.getoption("--api-url") or base_url)


def _chrome_options(headless: bool, mobile: bool) -> webdriver.ChromeOptions:
    opts = webdriver.ChromeOptions()
    if headless:
        opts.add_argument("--headless=new")
    opts.add_argument("--window-size=1280,900")
    opts.add_argument("--no-sandbox")
    if mobile:
        opts.add_experimental_option("mobileEmulation", {"deviceName": "Pixel 7"})
    if os.getenv("CHROME_BINARY"):  # optional: use a specific local Chrome build
        opts.binary_location = os.environ["CHROME_BINARY"]
    return opts


def _android_driver(appium_url: str):
    from appium import webdriver as appium_webdriver
    from appium.options.android import UiAutomator2Options

    opts = UiAutomator2Options()
    opts.platform_name = "Android"
    opts.automation_name = "UiAutomator2"
    opts.set_capability("browserName", "Chrome")
    opts.set_capability("appium:deviceName", os.getenv("ANDROID_DEVICE", "Android"))
    opts.set_capability("appium:newCommandTimeout", 180)
    # Skip Chrome's first-run screens on a fresh emulator.
    opts.set_capability("goog:chromeOptions", {"args": ["--disable-fre", "--no-first-run", "--no-default-browser-check"]})
    return appium_webdriver.Remote(appium_url, options=opts)


@pytest.fixture
def driver(pytestconfig, target):
    headless = not pytestconfig.getoption("--headed")
    if target == "android":
        drv = _android_driver(pytestconfig.getoption("--appium-url"))
    elif target == "firefox":
        opts = webdriver.FirefoxOptions()
        if headless:
            opts.add_argument("-headless")
        drv = webdriver.Firefox(options=opts)
        drv.set_window_size(1280, 900)
    else:
        # Optional local overrides; in CI, Selenium Manager picks the right driver for the installed Chrome.
        service = (
            webdriver.ChromeService(executable_path=os.environ["CHROMEDRIVER"],
                                    service_args=os.getenv("CHROMEDRIVER_ARGS", "").split() or None)
            if os.getenv("CHROMEDRIVER") else None
        )
        drv = webdriver.Chrome(options=_chrome_options(headless, target == "chrome-mobile"), service=service)
    yield drv
    drv.quit()


@pytest.fixture(autouse=True)
def reset_data(api):
    """Every test starts from the seeded catalogue and empty carts."""
    api.reset()


@pytest.fixture
def signed_in(driver, api, base_url):
    """Signs in through the API and stores the token, so UI tests skip the login form."""
    token = api.token()
    driver.get(f"{base_url}/")
    driver.execute_script("window.sessionStorage.setItem('token', arguments[0]);", token)
    return token


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    """Saves a screenshot for every failed test and links it in the HTML report."""
    outcome = yield
    report = outcome.get_result()
    drv = item.funcargs.get("driver")
    if report.when == "call" and report.failed and drv is not None:
        REPORTS.joinpath("screenshots").mkdir(parents=True, exist_ok=True)
        path = REPORTS / "screenshots" / f"{item.name}.png"
        try:
            drv.save_screenshot(str(path))
            html = item.config.pluginmanager.getplugin("html")
            if html:
                extras = getattr(report, "extras", [])
                extras.append(html.extras.image(str(path.relative_to(REPORTS))))
                report.extras = extras
        except Exception:  # a broken session must not hide the real failure
            pass
