from .base_page import BasePage, tid


class LoginPage(BasePage):
    EMAIL = tid("login-email")
    PASSWORD = tid("login-password")
    SUBMIT = tid("login-submit")
    ERROR = tid("login-error")

    def open(self) -> "LoginPage":
        self.open_path("/#/login")
        self.find(self.EMAIL)
        return self

    def sign_in(self, email: str, password: str) -> None:
        self.type(self.EMAIL, email)
        self.type(self.PASSWORD, password)
        self.click(self.SUBMIT)

    def error_text(self) -> str:
        self.wait.until(lambda d: d.find_element(*self.ERROR).text.strip() != "")
        return self.text_of(self.ERROR)
