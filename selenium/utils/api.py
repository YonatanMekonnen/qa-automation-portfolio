"""Small API helper: resets demo data and signs in without going through the UI."""
import requests

SHOPPER = {"email": "shopper@example.com", "password": "Passw0rd!"}
SECOND = {"email": "second@example.com", "password": "Passw0rd!"}
LOCKED = {"email": "locked@example.com", "password": "Passw0rd!"}


class ShopApi:
    def __init__(self, api_url: str):
        self.api_url = api_url.rstrip("/")

    def reset(self) -> None:
        res = requests.post(f"{self.api_url}/api/test/reset", timeout=10)
        res.raise_for_status()

    def token(self, user: dict = SHOPPER) -> str:
        res = requests.post(f"{self.api_url}/api/auth/login", json=user, timeout=10)
        res.raise_for_status()
        return res.json()["token"]
