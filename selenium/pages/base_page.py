from selenium.common.exceptions import StaleElementReferenceException
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver
from selenium.webdriver.remote.webelement import WebElement
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


def tid(test_id: str) -> tuple[str, str]:
    """Locator for a data-testid attribute."""
    return By.CSS_SELECTOR, f'[data-testid="{test_id}"]'


class BasePage:
    CART_COUNT = tid("cart-count")
    SIGN_IN_LINK = tid("nav-login")
    SIGN_OUT_BUTTON = tid("nav-logout")
    TOAST = tid("toast")

    def __init__(self, driver: WebDriver, base_url: str, timeout: float = 10):
        self.driver = driver
        self.base_url = base_url.rstrip("/")
        # The storefront re-renders views after each change, so a found element can go stale: retry those reads.
        self.wait = WebDriverWait(driver, timeout, ignored_exceptions=[StaleElementReferenceException])

    # -- navigation --------------------------------------------------------
    def open_path(self, path: str = "/") -> None:
        self.driver.get(f"{self.base_url}{path}")

    # -- element helpers (always wait, never sleep) -------------------------
    def find(self, locator) -> WebElement:
        return self.wait.until(EC.visibility_of_element_located(locator))

    def find_all(self, locator) -> list[WebElement]:
        self.wait.until(EC.presence_of_all_elements_located(locator))
        return self.driver.find_elements(*locator)

    def click(self, locator) -> None:
        self.wait.until(EC.element_to_be_clickable(locator)).click()

    def type(self, locator, text: str) -> None:
        el = self.find(locator)
        el.clear()
        el.send_keys(text)

    def text_of(self, locator) -> str:
        return self.wait.until(lambda d: d.find_element(*locator).is_displayed() and d.find_element(*locator).text.strip())

    def wait_for_text(self, locator, text: str) -> bool:
        return self.wait.until(EC.text_to_be_present_in_element(locator, text))

    def is_visible(self, locator) -> bool:
        els = self.driver.find_elements(*locator)
        return bool(els) and els[0].is_displayed()

    def wait_for_url_contains(self, fragment: str) -> bool:
        return self.wait.until(EC.url_contains(fragment))

    @property
    def cart_count(self) -> str:
        return self.text_of(self.CART_COUNT)
