import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CheckoutPage extends BasePage {
  readonly fullName: Locator;
  readonly address: Locator;
  readonly city: Locator;
  readonly placeOrderButton: Locator;
  readonly error: Locator;
  readonly confirmation: Locator;
  readonly orderId: Locator;
  readonly orderTotal: Locator;

  constructor(page: Page) {
    super(page);
    this.fullName = page.getByTestId('ship-name');
    this.address = page.getByTestId('ship-address');
    this.city = page.getByTestId('ship-city');
    this.placeOrderButton = page.getByTestId('place-order');
    this.error = page.getByTestId('checkout-error');
    this.confirmation = page.getByTestId('order-confirmation');
    this.orderId = page.getByTestId('order-id');
    this.orderTotal = page.getByTestId('order-total');
  }

  async fillShipping(details: { fullName: string; address: string; city: string }) {
    await this.fullName.fill(details.fullName);
    await this.address.fill(details.address);
    await this.city.fill(details.city);
  }

  async placeOrder() {
    await this.placeOrderButton.click();
  }
}
