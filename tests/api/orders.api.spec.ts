import { test, expect } from '@playwright/test';
import { ApiClient } from '../fixtures/api-client';
import { validate, why } from '../fixtures/schemas';
import { products, shipping, users } from '../fixtures/test-data';

test.describe('Orders API', () => {
  let api: ApiClient;

  test.beforeEach(async ({ request }) => {
    api = new ApiClient(request);
    await api.reset();
    await api.login();
  });

  test('placing an order confirms it, empties the cart and reduces stock', async ({ request }) => {
    await api.addToCart(products.whiteHoney.id, 2);
    const res = await api.post('/api/orders', { shipping });
    expect(res.status()).toBe(201);
    const order = await res.json();
    expect(validate.order(order), why(validate.order)).toBe(true);
    expect(order.totalCents).toBe(2 * products.whiteHoney.priceCents + 500);

    expect((await (await api.get('/api/cart')).json()).items).toEqual([]);
    const product = await (await request.get(`/api/products/${products.whiteHoney.id}`)).json();
    expect(product.stock).toBe(products.whiteHoney.stock - 2);
  });

  test('the order can be read back by its owner', async () => {
    await api.addToCart(products.wildflower.id, 1);
    const order = await (await api.post('/api/orders', { shipping })).json();
    const res = await api.get(`/api/orders/${order.id}`);
    expect(res.status()).toBe(200);
    expect((await res.json()).id).toBe(order.id);
  });

  test('an empty cart cannot be ordered', async () => {
    const res = await api.post('/api/orders', { shipping });
    expect(res.status()).toBe(409);
    expect((await res.json()).error.code).toBe('CART_EMPTY');
  });

  test('missing shipping fields are listed in the error', async () => {
    await api.addToCart(products.wildflower.id, 1);
    const res = await api.post('/api/orders', { shipping: { fullName: 'A', address: '  ' } });
    expect(res.status()).toBe(400);
    expect((await res.json()).error.fields).toEqual(['address', 'city']);
  });

  test('checkout catches an over-stock cart created through BUG-001', async () => {
    await api.addToCart(products.honeycomb.id, 1);
    await api.patch(`/api/cart/items/${products.honeycomb.id}`, { quantity: 50 });
    const res = await api.post('/api/orders', { shipping });
    expect(res.status()).toBe(409);
    expect((await res.json()).error.code).toBe('OUT_OF_STOCK');
  });

  test("a user cannot read another user's order (IDOR check)", async ({ playwright, baseURL }) => {
    await api.addToCart(products.wildflower.id, 1);
    const order = await (await api.post('/api/orders', { shipping })).json();

    const otherContext = await playwright.request.newContext({ baseURL });
    const other = new ApiClient(otherContext);
    await other.login(users.second.email, users.second.password);
    const res = await other.get(`/api/orders/${order.id}`);
    // 404 rather than 403, so order ids cannot be confirmed by guessing.
    expect(res.status()).toBe(404);
    await otherContext.dispose();
  });

  test('order lookup requires authentication', async ({ request }) => {
    await api.addToCart(products.wildflower.id, 1);
    const order = await (await api.post('/api/orders', { shipping })).json();
    expect((await request.get(`/api/orders/${order.id}`)).status()).toBe(401);
  });

  test('unknown order id returns 404', async () => {
    expect((await api.get('/api/orders/ord-00000000')).status()).toBe(404);
  });
});
