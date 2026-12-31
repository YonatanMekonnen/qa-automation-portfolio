import { test, expect } from './fixtures';
import { products } from '../fixtures/test-data';

test.describe('Catalogue', () => {
  test('shows every product with name, price and stock @smoke @mobile', async ({ catalog }) => {
    await catalog.open();
    await expect(catalog.cards).toHaveCount(6);
    const card = catalog.card(products.wildflower.name);
    await expect(card.getByTestId('product-price')).toHaveText('$12.50');
    await expect(card.getByTestId('product-stock')).toHaveText('20 in stock');
  });

  test('out-of-stock products cannot be added', async ({ catalog }) => {
    await catalog.open();
    const card = catalog.card(products.giftBox.name);
    await expect(card.getByTestId('product-stock')).toHaveText('Out of stock');
    await expect(card.getByTestId('add-to-cart')).toBeDisabled();
  });

  test('search narrows the list and updates the URL @mobile', async ({ catalog, page }) => {
    await catalog.open();
    await catalog.search('honeycomb');
    await expect(catalog.cards).toHaveCount(1);
    await expect(catalog.resultCount).toHaveText('1 product');
    await expect(page).toHaveURL(/q=honeycomb/);
  });

  test('a search with no results shows an empty state', async ({ catalog }) => {
    await catalog.open();
    await catalog.search('chocolate');
    await expect(catalog.emptyState).toBeVisible();
    await expect(catalog.resultCount).toHaveText('0 products');
  });

  test('search text containing HTML is shown as text, not rendered', async ({ catalog, page }) => {
    let dialogOpened = false;
    page.on('dialog', async (d) => {
      dialogOpened = true;
      await d.dismiss();
    });
    await page.goto(`/#/?q=${encodeURIComponent('"><img src=x onerror=alert(1)>')}`);
    await expect(catalog.emptyState).toBeVisible();
    await expect(catalog.searchInput).toHaveValue('"><img src=x onerror=alert(1)>');
    expect(dialogOpened).toBe(false);
  });

  test('adding to cart while signed out asks the user to sign in', async ({ catalog, page }) => {
    await catalog.open();
    await catalog.addToCart(products.wildflower.name);
    await expect(page).toHaveURL(/#\/login/);
  });
});
