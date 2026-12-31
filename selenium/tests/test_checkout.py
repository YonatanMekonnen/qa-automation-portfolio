import re

import pytest

from pages.cart_page import CartPage
from pages.catalog_page import CatalogPage
from pages.checkout_page import CheckoutPage

WILDFLOWER = "Wildflower Honey 500g"
WHITE_HONEY = "Highland White Honey 350g"
HONEYCOMB = "Raw Honeycomb 250g"


@pytest.mark.smoke
@pytest.mark.mobile
def test_shopper_buys_two_items_end_to_end(driver, base_url, signed_in):
    catalog = CatalogPage(driver, base_url).open()
    catalog.add_to_cart(WILDFLOWER, expected_count="1")
    catalog.add_to_cart(WHITE_HONEY, expected_count="2")

    cart = CartPage(driver, base_url).open()
    assert len(cart.rows()) == 2
    assert cart.text_of(cart.SUBTOTAL) == "$30.50"
    assert cart.text_of(cart.SHIPPING) == "$5.00"
    assert cart.text_of(cart.TOTAL) == "$35.50"

    cart.go_to_checkout()
    checkout = CheckoutPage(driver, base_url)
    checkout.fill_shipping("Abebe Bekele", "Bole Road 12", "Addis Ababa")
    checkout.place_order()

    assert checkout.find(checkout.CONFIRMATION).is_displayed()
    assert re.fullmatch(r"ord-[0-9a-f]{8}", checkout.text_of(checkout.ORDER_ID))
    assert checkout.text_of(checkout.ORDER_TOTAL) == "$35.50"
    checkout.wait_for_text(checkout.CART_COUNT, "0")


def test_quantity_change_updates_totals(driver, base_url, signed_in):
    CatalogPage(driver, base_url).open().add_to_cart(WILDFLOWER, expected_count="1")
    cart = CartPage(driver, base_url).open()
    cart.set_quantity(WILDFLOWER, 3)
    cart.wait_for_text(cart.TOTAL, "$42.50")
    assert cart.line_total(WILDFLOWER) == "$37.50"
    assert cart.text_of(cart.TOTAL) == "$42.50"


def test_free_shipping_from_fifty_dollars(driver, base_url, signed_in):
    CatalogPage(driver, base_url).open().add_to_cart(HONEYCOMB, expected_count="1")
    cart = CartPage(driver, base_url).open()
    cart.set_quantity(HONEYCOMB, 3)
    cart.wait_for_text(cart.SUBTOTAL, "$66.00")
    assert cart.text_of(cart.SHIPPING) == "Free"


def test_removing_last_item_shows_empty_cart(driver, base_url, signed_in):
    CatalogPage(driver, base_url).open().add_to_cart(WILDFLOWER, expected_count="1")
    cart = CartPage(driver, base_url).open()
    cart.remove(WILDFLOWER)
    assert cart.find(cart.EMPTY).is_displayed()


def test_checkout_requires_shipping_details(driver, base_url, signed_in):
    CatalogPage(driver, base_url).open().add_to_cart(WILDFLOWER, expected_count="1")
    cart = CartPage(driver, base_url).open()
    cart.go_to_checkout()
    checkout = CheckoutPage(driver, base_url)
    checkout.place_order()
    assert checkout.error_text() == "Shipping details are incomplete."


@pytest.mark.xfail(reason="BUG-001: cart quantity can be set above stock", strict=True)
def test_cart_refuses_quantity_above_stock(driver, base_url, signed_in):
    CatalogPage(driver, base_url).open().add_to_cart(HONEYCOMB, expected_count="1")
    cart = CartPage(driver, base_url).open()
    cart.set_quantity(HONEYCOMB, 50)
    cart.wait_for_text(cart.TOAST, "Only 5 left in stock.")
