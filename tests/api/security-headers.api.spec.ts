import { test, expect } from '@playwright/test';

test.describe('Security headers', () => {
  test('HTML responses send hardening headers', async ({ request }) => {
    const headers = (await request.get('/')).headers();
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('no-referrer');
    expect(headers['x-powered-by']).toBeUndefined();
  });

  test('API responses are not cached', async ({ request }) => {
    expect((await request.get('/api/products')).headers()['cache-control']).toBe('no-store');
  });

  test('unknown API routes return JSON 404, not the HTML app', async ({ request }) => {
    const res = await request.get('/api/does-not-exist');
    expect(res.status()).toBe(404);
    expect(res.headers()['content-type']).toContain('application/json');
  });

  test('oversized request bodies are refused', async ({ request }) => {
    const res = await request.post('/api/auth/login', { data: { email: 'a'.repeat(20_000), password: 'x' } });
    expect(res.status()).toBe(413);
  });
});
