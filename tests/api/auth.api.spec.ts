import { test, expect } from '@playwright/test';
import { ApiClient } from '../fixtures/api-client';
import { users } from '../fixtures/test-data';
import { validate, why } from '../fixtures/schemas';

test.describe('Auth API', () => {
  let api: ApiClient;

  test.beforeEach(async ({ request }) => {
    api = new ApiClient(request);
    await api.reset();
  });

  test('valid credentials return a bearer token and the user profile', async () => {
    const res = await api.login();
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.token).toMatch(/^[0-9a-f]{48}$/);
    expect(body.user).toEqual({ id: 'u-1', email: users.shopper.email, name: 'Demo Shopper' });
    expect(body.user).not.toHaveProperty('password');
  });

  test('email is matched case-insensitively', async () => {
    const res = await api.login(users.shopper.email.toUpperCase(), users.shopper.password);
    expect(res.status()).toBe(200);
  });

  const invalid = [
    { title: 'wrong password', email: users.shopper.email, password: 'wrong', status: 401, code: 'INVALID_CREDENTIALS' },
    { title: 'unknown email', email: 'nobody@example.com', password: 'Passw0rd!', status: 401, code: 'INVALID_CREDENTIALS' },
    { title: 'locked account', email: users.locked.email, password: users.locked.password, status: 423, code: 'ACCOUNT_LOCKED' },
    { title: 'missing password', email: users.shopper.email, password: '', status: 400, code: 'VALIDATION_ERROR' },
  ];
  for (const c of invalid) {
    test(`login is rejected for ${c.title}`, async () => {
      const res = await api.login(c.email, c.password);
      expect(res.status()).toBe(c.status);
      const body = await res.json();
      expect(validate.error(body), why(validate.error)).toBe(true);
      expect(body.error.code).toBe(c.code);
    });
  }

  test('wrong password and unknown email give the same message (no user enumeration)', async () => {
    const a = await (await api.login(users.shopper.email, 'wrong')).json();
    const b = await (await api.login('nobody@example.com', 'wrong')).json();
    expect(a.error.message).toBe(b.error.message);
  });

  test('malformed JSON body returns 400 instead of a server error', async ({ request }) => {
    const res = await request.post('/api/auth/login', {
      headers: { 'Content-Type': 'application/json' },
      data: '{"email": "shopper@example.com",',
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).error.code).toBe('BAD_JSON');
  });

  test('a token stops working after logout', async () => {
    await api.login();
    expect((await api.get('/api/cart')).status()).toBe(200);
    expect((await api.post('/api/auth/logout')).status()).toBe(204);
    expect((await api.get('/api/cart')).status()).toBe(401);
  });

  test('protected routes reject missing and forged tokens', async ({ request }) => {
    expect((await request.get('/api/cart')).status()).toBe(401);
    const forged = await request.get('/api/cart', { headers: { Authorization: `Bearer ${'0'.repeat(48)}` } });
    expect(forged.status()).toBe(401);
  });
});
