import { APIRequestContext, expect } from '@playwright/test';
import { users } from './test-data';

/** Thin wrapper over Playwright's request context so specs read like the API contract. */
export class ApiClient {
  private token?: string;

  constructor(private readonly request: APIRequestContext) {}

  async reset() {
    const res = await this.request.post('/api/test/reset');
    expect(res.status(), 'test reset endpoint').toBe(204);
  }

  async login(email: string = users.shopper.email, password: string = users.shopper.password) {
    const res = await this.request.post('/api/auth/login', { data: { email, password } });
    this.token = res.ok() ? (await res.json()).token : undefined;
    return res;
  }

  get authHeader(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  get(path: string) {
    return this.request.get(path, { headers: this.authHeader });
  }

  post(path: string, data?: unknown) {
    return this.request.post(path, { headers: this.authHeader, data });
  }

  patch(path: string, data?: unknown) {
    return this.request.patch(path, { headers: this.authHeader, data });
  }

  delete(path: string) {
    return this.request.delete(path, { headers: this.authHeader });
  }

  addToCart(productId: string, quantity = 1) {
    return this.post('/api/cart/items', { productId, quantity });
  }
}
