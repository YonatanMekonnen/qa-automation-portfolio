import pytest

from pages.cart_page import CartPage
from pages.login_page import LoginPage
from utils.api import LOCKED, SHOPPER


@pytest.mark.smoke
@pytest.mark.mobile
def test_shopper_can_sign_in_and_out(driver, base_url):
    login = LoginPage(driver, base_url).open()
    login.sign_in(SHOPPER["email"], SHOPPER["password"])
    login.find(login.SIGN_OUT_BUTTON)
    assert not login.is_visible(login.SIGN_IN_LINK)

    login.click(login.SIGN_OUT_BUTTON)
    assert login.find(login.SIGN_IN_LINK).is_displayed()


@pytest.mark.parametrize(
    "email, password, message",
    [
        (SHOPPER["email"], "wrong-password", "Email or password is incorrect."),
        ("nobody@example.com", "Passw0rd!", "Email or password is incorrect."),
        (LOCKED["email"], LOCKED["password"], "This account is locked."),
        ("", "", "Email and password are required."),
    ],
    ids=["wrong-password", "unknown-email", "locked-account", "empty-form"],
)
def test_sign_in_errors(driver, base_url, email, password, message):
    login = LoginPage(driver, base_url).open()
    login.sign_in(email, password)
    assert login.error_text() == message
    assert "#/login" in driver.current_url


def test_password_field_is_masked(driver, base_url):
    login = LoginPage(driver, base_url).open()
    assert login.find(login.PASSWORD).get_attribute("type") == "password"


def test_signed_out_user_is_sent_back_after_sign_in(driver, base_url):
    CartPage(driver, base_url).open_path("/#/cart")
    login = LoginPage(driver, base_url)
    login.wait_for_url_contains("#/login?next=")
    login.sign_in(SHOPPER["email"], SHOPPER["password"])
    login.wait.until(lambda d: d.current_url.endswith("#/cart"))
