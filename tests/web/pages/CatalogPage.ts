import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CatalogPage extends BasePage {
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly cards: Locator;
  readonly resultCount: Locator;
  readonly emptyState: Locator;

  constructor(page: Page) {
    super(page);
    this.searchInput = page.getByTestId('search-input');
    this.searchButton = page.getByTestId('search-submit');
    this.cards = page.getByTestId('product-card');
    this.resultCount = page.getByTestId('result-count');
    this.emptyState = page.getByTestId('empty-state');
  }

  async open() {
    await this.page.goto('/');
  }

  async search(term: string) {
    await this.searchInput.fill(term);
    await this.searchButton.click();
  }

  card(productName: string) {
    return this.cards.filter({ has: this.page.getByTestId('product-name').getByText(productName, { exact: true }) });
  }

  async addToCart(productName: string) {
    await this.card(productName).getByTestId('add-to-cart').click();
  }
}
