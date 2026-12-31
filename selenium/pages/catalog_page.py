from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webelement import WebElement

from .base_page import BasePage, tid


class CatalogPage(BasePage):
    SEARCH_INPUT = tid("search-input")
    SEARCH_BUTTON = tid("search-submit")
    CARDS = tid("product-card")
    RESULT_COUNT = tid("result-count")
    EMPTY_STATE = tid("empty-state")

    def open(self) -> "CatalogPage":
        self.open_path("/")
        self.find_all(self.CARDS)
        return self

    def search(self, term: str) -> None:
        self.type(self.SEARCH_INPUT, term)
        self.click(self.SEARCH_BUTTON)

    def cards(self) -> list[WebElement]:
        return self.driver.find_elements(*self.CARDS)

    def card(self, product_name: str) -> WebElement:
        xpath = (
            "//*[@data-testid='product-card']"
            f"[.//*[@data-testid='product-name' and normalize-space()='{product_name}']]"
        )
        return self.find((By.XPATH, xpath))

    def price_of(self, product_name: str) -> str:
        return self.card(product_name).find_element(*tid("product-price")).text

    def stock_of(self, product_name: str) -> str:
        return self.card(product_name).find_element(*tid("product-stock")).text

    def add_button(self, product_name: str) -> WebElement:
        return self.card(product_name).find_element(*tid("add-to-cart"))

    def add_to_cart(self, product_name: str, expected_count: str | None = None) -> None:
        self.add_button(product_name).click()
        if expected_count is not None:
            self.wait_for_text(self.CART_COUNT, expected_count)
