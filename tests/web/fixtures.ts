import { test as base, expect } from '@playwright/test';
import { CatalogPage } from './pages/CatalogPage';
import { LoginPage } from './pages/LoginPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { users } from '../fixtures/test-data';

type Pages = {
  catalog: CatalogPage;
  login: LoginPage;
  cart: CartPage;
  checkout: CheckoutPage;
  signedIn: void;
  resetData: void;
};

export const test = base.extend<Pages>({
  catalog: async ({ page }, use) => use(new CatalogPage(page)),
  login: async ({ page }, use) => use(new LoginPage(page)),
  cart: async ({ page }, use) => use(new CartPage(page)),
  checkout: async ({ page }, use) => use(new CheckoutPage(page)),
  /** Signs in through the API and seeds the session token, so UI tests skip the login screen. */
  /** Auto fixture: every test starts from the seeded catalogue and empty carts. */
  resetData: [
    async ({ request }, use) => {
      await request.post('/api/test/reset');
      await use();
    },
    { auto: true },
  ],
  signedIn: async ({ page, request, resetData }, use) => {
    void resetData;
    const res = await request.post('/api/auth/login', { data: users.shopper });
    const { token } = await res.json();
    await page.addInitScript((t) => window.sessionStorage.setItem('token', t), token);
    await use();
  },
});

export { expect };
