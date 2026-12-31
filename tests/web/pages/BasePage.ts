import { Locator, Page } from '@playwright/test';

export abstract class BasePage {
  readonly cartCount: Locator;
  readonly signInLink: Locator;
  readonly signOutButton: Locator;
  readonly toast: Locator;

  constructor(protected readonly page: Page) {
    this.cartCount = page.getByTestId('cart-count');
    this.signInLink = page.getByTestId('nav-login');
    this.signOutButton = page.getByTestId('nav-logout');
    this.toast = page.getByTestId('toast');
  }

  /** Resets the in-memory demo store so each test starts from known data. */
  async resetData() {
    await this.page.request.post('/api/test/reset');
  }
}
