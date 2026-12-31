import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './fixtures';
import { products } from '../fixtures/test-data';

const pages = [
  { name: 'catalogue', path: '/' },
  { name: 'sign in', path: '/#/login' },
];

test.describe('Accessibility (WCAG 2.1 A and AA, automated rules)', () => {
  for (const p of pages) {
    test(`${p.name} page has no detectable violations`, async ({ page }) => {
      await page.goto(p.path);
      await page.locator('main h1').waitFor();
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
    });
  }

  test('cart page has no detectable violations', async ({ signedIn, catalog, cart, page }) => {
    void signedIn;
    await catalog.open();
    await catalog.addToCart(products.wildflower.name);
    await expect(catalog.cartCount).toHaveText('1');
    await cart.open();
    await expect(cart.rows).toHaveCount(1);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });

  test('sign-in form can be completed with the keyboard only', async ({ login, page }) => {
    await login.open();
    await login.email.focus();
    await page.keyboard.type('shopper@example.com');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Passw0rd!');
    await page.keyboard.press('Enter');
    await expect(login.signOutButton).toBeVisible();
  });
});
