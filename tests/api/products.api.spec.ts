import { test, expect } from '@playwright/test';
import { validate, why } from '../fixtures/schemas';
import { products } from '../fixtures/test-data';

test.describe('Products API', () => {
  test('lists the full catalogue in the documented shape', async ({ request }) => {
    const res = await request.get('/api/products');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    const body = await res.json();
    expect(validate.productList(body), why(validate.productList)).toBe(true);
    expect(body.count).toBe(body.products.length);
    expect(body.count).toBe(6);
  });

  test('search is case-insensitive and matches part of the name', async ({ request }) => {
    const body = await (await request.get('/api/products?q=HONEYCOMB')).json();
    expect(body.products.map((p: { id: string }) => p.id)).toEqual([products.honeycomb.id]);
  });

  test('category filter returns only that category', async ({ request }) => {
    const body = await (await request.get('/api/products?category=honey')).json();
    expect(body.count).toBeGreaterThan(0);
    for (const p of body.products) expect(p.category).toBe('honey');
  });

  test('a search with no match returns an empty list, not an error', async ({ request }) => {
    const res = await request.get('/api/products?q=no-such-product');
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ count: 0, products: [] });
  });

  test('search input is treated as text (no injection or server error)', async ({ request }) => {
    for (const q of ["' OR 1=1 --", '<script>alert(1)</script>', '%00', '.*']) {
      const res = await request.get(`/api/products?q=${encodeURIComponent(q)}`);
      expect(res.status(), `query ${q}`).toBe(200);
      expect((await res.json()).count, `query ${q}`).toBe(0);
    }
  });

  test('gets one product by id', async ({ request }) => {
    const res = await request.get(`/api/products/${products.wildflower.id}`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(validate.product(body), why(validate.product)).toBe(true);
    expect(body).toMatchObject({ name: products.wildflower.name, priceCents: products.wildflower.priceCents });
  });

  test('unknown product id returns 404 with the error contract', async ({ request }) => {
    const res = await request.get('/api/products/p-999');
    expect(res.status()).toBe(404);
    expect(validate.error(await res.json())).toBe(true);
  });

  test('responds within 1 second (smoke-level budget; k6 covers real load)', async ({ request }) => {
    const started = Date.now();
    await request.get('/api/products');
    expect(Date.now() - started).toBeLessThan(1000);
  });
});
