import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  readonly rows: Locator;
  readonly subtotal: Locator;
  readonly shipping: Locator;
  readonly total: Locator;
  readonly checkoutButton: Locator;
  readonly emptyMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.rows = page.getByTestId('cart-row');
    this.subtotal = page.getByTestId('cart-subtotal');
    this.shipping = page.getByTestId('cart-shipping');
    this.total = page.getByTestId('cart-total');
    this.checkoutButton = page.getByTestId('checkout');
    this.emptyMessage = page.getByTestId('cart-empty');
  }

  async open() {
    await this.page.goto('/#/cart');
  }

  row(productName: string) {
    return this.rows.filter({ hasText: productName });
  }

  async setQuantity(productName: string, quantity: number) {
    const input = this.row(productName).getByTestId('cart-qty');
    await input.fill(String(quantity));
    await input.press('Enter');
    await input.blur();
  }

  async remove(productName: string) {
    await this.row(productName).getByTestId('cart-remove').click();
  }
}
