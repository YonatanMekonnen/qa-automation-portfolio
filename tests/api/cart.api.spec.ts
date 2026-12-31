import { test, expect } from '@playwright/test';
import { ApiClient } from '../fixtures/api-client';
import { validate, why } from '../fixtures/schemas';
import { products, SHIPPING_CENTS, users } from '../fixtures/test-data';

test.describe('Cart API', () => {
  let api: ApiClient;

  test.beforeEach(async ({ request }) => {
    api = new ApiClient(request);
    await api.reset();
    await api.login();
  });

  test('a new cart is empty with zero totals', async () => {
    const body = await (await api.get('/api/cart')).json();
    expect(body).toEqual({ items: [], subtotalCents: 0, shippingCents: 0, totalCents: 0 });
  });

  test('adding items calculates line totals, subtotal and shipping', async () => {
    const res = await api.addToCart(products.wildflower.id, 2);
    expect(res.status()).toBe(201);
    const cart = await res.json();
    expect(validate.cart(cart), why(validate.cart)).toBe(true);
    expect(cart.items[0]).toMatchObject({ productId: products.wildflower.id, quantity: 2, lineTotalCents: 2500 });
    expect(cart.subtotalCents).toBe(2500);
    expect(cart.shippingCents).toBe(SHIPPING_CENTS);
    expect(cart.totalCents).toBe(2500 + SHIPPING_CENTS);
  });

  test('adding the same product twice merges into one line', async () => {
    await api.addToCart(products.wildflower.id, 1);
    const cart = await (await api.addToCart(products.wildflower.id, 3)).json();
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].quantity).toBe(4);
  });

  test('shipping is free at the $50.00 threshold (boundary)', async () => {
    // 2 x 22.00 + 1 x 6.50 = 50.50 -> free; 2 x 22.00 = 44.00 -> paid
    let cart = await (await api.addToCart(products.honeycomb.id, 2)).json();
    expect(cart.shippingCents).toBe(SHIPPING_CENTS);
    cart = await (await api.addToCart('p-104', 1)).json();
    expect(cart.subtotalCents).toBe(5050);
    expect(cart.shippingCents).toBe(0);
  });

  for (const quantity of [0, -1, 1.5, '2', null]) {
    test(`rejects invalid quantity ${JSON.stringify(quantity)}`, async () => {
      const res = await api.addToCart(products.wildflower.id, quantity as number);
      expect(res.status()).toBe(400);
      expect((await res.json()).error.code).toBe('VALIDATION_ERROR');
    });
  }

  test('cannot add more than the available stock', async () => {
    const res = await api.addToCart(products.honeycomb.id, products.honeycomb.stock + 1);
    expect(res.status()).toBe(409);
    const body = await res.json();
    expect(body.error).toMatchObject({ code: 'INSUFFICIENT_STOCK', available: products.honeycomb.stock });
  });

  test('cannot add an out-of-stock product', async () => {
    const res = await api.addToCart(products.giftBox.id, 1);
    expect(res.status()).toBe(409);
  });

  test('updating quantity recalculates totals', async () => {
    await api.addToCart(products.whiteHoney.id, 1);
    const cart = await (await api.patch(`/api/cart/items/${products.whiteHoney.id}`, { quantity: 3 })).json();
    expect(cart.items[0].quantity).toBe(3);
    expect(cart.subtotalCents).toBe(3 * products.whiteHoney.priceCents);
  });

  test('updating quantity above stock is rejected', async () => {
    test.info().annotations.push({ type: 'issue', description: 'BUG-001: PATCH /api/cart/items ignores stock limit' });
    // Known defect: this expectation documents the correct behaviour and is expected to fail until BUG-001 is fixed.
    test.fail();
    await api.addToCart(products.honeycomb.id, 1);
    const res = await api.patch(`/api/cart/items/${products.honeycomb.id}`, { quantity: 50 });
    expect(res.status()).toBe(409);
  });

  test('removing an item empties the cart', async () => {
    await api.addToCart(products.wildflower.id, 1);
    const res = await api.delete(`/api/cart/items/${products.wildflower.id}`);
    expect(res.status()).toBe(200);
    expect((await res.json()).items).toEqual([]);
  });

  test('removing an item that is not in the cart returns 404', async () => {
    expect((await api.delete(`/api/cart/items/${products.wildflower.id}`)).status()).toBe(404);
  });

  test('carts are isolated between users', async ({ playwright, baseURL }) => {
    await api.addToCart(products.wildflower.id, 2);
    const other = await playwright.request.newContext({ baseURL });
    const second = new ApiClient(other);
    await second.login(users.second.email, users.second.password);
    expect((await (await second.get('/api/cart')).json()).items).toEqual([]);
    await other.dispose();
  });
});
