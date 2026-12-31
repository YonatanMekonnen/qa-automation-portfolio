import http from 'k6/http';
import { check, group, sleep } from 'k6';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

let token; // one session per virtual user

function login() {
  const res = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: 'shopper@example.com', password: 'Passw0rd!' }),
    { headers: JSON_HEADERS, tags: { name: 'POST /api/auth/login' } },
  );
  check(res, { 'login 200': (r) => r.status === 200 });
  return res.json('token');
}

/** A shopper browses the catalogue and searches. */
export function browse() {
  group('browse', () => {
    const list = http.get(`${BASE_URL}/api/products`, { tags: { name: 'GET /api/products' } });
    check(list, {
      'list 200': (r) => r.status === 200,
      'list has products': (r) => r.json('count') > 0,
    });
    const search = http.get(`${BASE_URL}/api/products?q=honey`, { tags: { name: 'GET /api/products?q' } });
    check(search, { 'search 200': (r) => r.status === 200 });
    const one = http.get(`${BASE_URL}/api/products/p-100`, { tags: { name: 'GET /api/products/:id' } });
    check(one, { 'product 200': (r) => r.status === 200 });
  });
}

/** A signed-in shopper adds to the cart, reads it and removes the item again (keeps stock stable). */
export function useCart() {
  group('cart', () => {
    if (!token) token = login();
    const auth = { headers: { ...JSON_HEADERS, Authorization: `Bearer ${token}` } };
    const add = http.post(`${BASE_URL}/api/cart/items`, JSON.stringify({ productId: 'p-104', quantity: 1 }), {
      ...auth,
      tags: { name: 'POST /api/cart/items' },
    });
    check(add, { 'add 201': (r) => r.status === 201 });
    const cart = http.get(`${BASE_URL}/api/cart`, { ...auth, tags: { name: 'GET /api/cart' } });
    check(cart, { 'cart 200': (r) => r.status === 200 });
    const del = http.del(`${BASE_URL}/api/cart/items/p-104`, null, { ...auth, tags: { name: 'DELETE /api/cart/items/:id' } });
    check(del, { 'remove 200': (r) => r.status === 200 });
  });
}

export function resetData() {
  const res = http.post(`${BASE_URL}/api/test/reset`);
  if (res.status !== 204) throw new Error(`reset failed with ${res.status}; is the app running at ${BASE_URL}?`);
}

export function think() {
  sleep(Math.random() * 1 + 0.5);
}
