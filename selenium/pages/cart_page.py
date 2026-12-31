from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.remote.webelement import WebElement

from .base_page import BasePage, tid


class CartPage(BasePage):
    ROWS = tid("cart-row")
    SUBTOTAL = tid("cart-subtotal")
    SHIPPING = tid("cart-shipping")
    TOTAL = tid("cart-total")
    CHECKOUT = tid("checkout")
    EMPTY = tid("cart-empty")

    def open(self) -> "CartPage":
        self.open_path("/#/cart")
        self.wait.until(lambda d: d.find_elements(*self.ROWS) or d.find_elements(*self.EMPTY))
        return self

    def rows(self) -> list[WebElement]:
        return self.driver.find_elements(*self.ROWS)

    def row(self, product_name: str) -> WebElement:
        return self.find((By.XPATH, f"//*[@data-testid='cart-row'][contains(., '{product_name}')]"))

    def line_total(self, product_name: str) -> str:
        locator = (By.XPATH, f"//*[@data-testid='cart-row'][contains(., '{product_name}')]//*[@data-testid='cart-line-total']")
        return self.text_of(locator)

    def set_quantity(self, product_name: str, quantity: int) -> None:
        qty = self.row(product_name).find_element(*tid("cart-qty"))
        # Select-and-replace instead of clear(): clear() fires a change event of its own,
        # which re-renders the cart before the new value is typed.
        qty.send_keys(Keys.CONTROL, "a")
        qty.send_keys(str(quantity), Keys.TAB)  # the change event fires when the field loses focus

    def remove(self, product_name: str) -> None:
        self.row(product_name).find_element(*tid("cart-remove")).click()

    def go_to_checkout(self) -> None:
        self.click(self.CHECKOUT)
