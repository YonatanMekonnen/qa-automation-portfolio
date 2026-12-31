import { test, expect } from './fixtures';
import { products, shipping } from '../fixtures/test-data';

test.describe('Cart and checkout', () => {
  test('shopper buys two items end to end @smoke @mobile', async ({ signedIn, catalog, cart, checkout, page }) => {
    void signedIn;
    await catalog.open();
    await catalog.addToCart(products.wildflower.name);
    await expect(catalog.toast).toHaveText('Added to cart');
    await catalog.addToCart(products.whiteHoney.name);
    await expect(catalog.cartCount).toHaveText('2');

    await cart.open();
    await expect(cart.rows).toHaveCount(2);
    await expect(cart.subtotal).toHaveText('$30.50');
    await expect(cart.shipping).toHaveText('$5.00');
    await expect(cart.total).toHaveText('$35.50');

    await cart.checkoutButton.click();
    await checkout.fillShipping(shipping);
    await checkout.placeOrder();

    await expect(checkout.confirmation).toBeVisible();
    await expect(checkout.orderId).toHaveText(/^ord-[0-9a-f]{8}$/);
    await expect(checkout.orderTotal).toHaveText('$35.50');
    await expect(catalog.cartCount).toHaveText('0');
    await expect(page).toHaveURL(/#\/order\/ord-/);
  });

  test('changing quantity updates line and order totals', async ({ signedIn, catalog, cart }) => {
    void signedIn;
    await catalog.open();
    await catalog.addToCart(products.wildflower.name);
    await expect(catalog.cartCount).toHaveText('1');
    await cart.open();
    await cart.setQuantity(products.wildflower.name, 3);
    await expect(cart.row(products.wildflower.name).getByTestId('cart-line-total')).toHaveText('$37.50');
    await expect(cart.total).toHaveText('$42.50');
    await expect(cart.cartCount).toHaveText('3');
  });

  test('orders of $50.00 or more ship free', async ({ signedIn, catalog, cart }) => {
    void signedIn;
    await catalog.open();
    await catalog.addToCart(products.honeycomb.name);
    await expect(catalog.cartCount).toHaveText('1');
    await cart.open();
    await cart.setQuantity(products.honeycomb.name, 3);
    await expect(cart.subtotal).toHaveText('$66.00');
    await expect(cart.shipping).toHaveText('Free');
  });

  test('removing the last item shows the empty cart', async ({ signedIn, catalog, cart }) => {
    void signedIn;
    await catalog.open();
    await catalog.addToCart(products.wildflower.name);
    await expect(catalog.cartCount).toHaveText('1');
    await cart.open();
    await cart.remove(products.wildflower.name);
    await expect(cart.emptyMessage).toBeVisible();
  });

  test('checkout lists a clear error when shipping details are missing', async ({ signedIn, catalog, cart, checkout }) => {
    void signedIn;
    await catalog.open();
    await catalog.addToCart(products.wildflower.name);
    await expect(catalog.cartCount).toHaveText('1');
    await cart.open();
    await cart.checkoutButton.click();
    await checkout.placeOrder();
    await expect(checkout.error).toHaveText('Shipping details are incomplete.');
  });

  test('cart refuses a quantity above stock (BUG-001)', async ({ signedIn, catalog, cart }) => {
    test.info().annotations.push({ type: 'issue', description: 'BUG-001: cart quantity can exceed stock' });
    test.fail(); // Known defect: remove this line when BUG-001 is fixed.
    void signedIn;
    await catalog.open();
    await catalog.addToCart(products.honeycomb.name);
    await expect(catalog.cartCount).toHaveText('1');
    await cart.open();
    await cart.setQuantity(products.honeycomb.name, 50);
    await expect(cart.toast).toHaveText('Only 5 left in stock.');
  });
});
