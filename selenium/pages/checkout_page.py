from .base_page import BasePage, tid


class CheckoutPage(BasePage):
    FULL_NAME = tid("ship-name")
    ADDRESS = tid("ship-address")
    CITY = tid("ship-city")
    PLACE_ORDER = tid("place-order")
    ERROR = tid("checkout-error")
    CONFIRMATION = tid("order-confirmation")
    ORDER_ID = tid("order-id")
    ORDER_TOTAL = tid("order-total")

    def fill_shipping(self, full_name: str, address: str, city: str) -> None:
        self.type(self.FULL_NAME, full_name)
        self.type(self.ADDRESS, address)
        self.type(self.CITY, city)

    def place_order(self) -> None:
        self.click(self.PLACE_ORDER)

    def error_text(self) -> str:
        self.wait.until(lambda d: d.find_element(*self.ERROR).text.strip() != "")
        return self.text_of(self.ERROR)
