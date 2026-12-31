import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 3000);
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`;

// Optional: point Chromium-based projects at a locally installed browser.
const chromiumLaunch = process.env.CHROMIUM_PATH
  ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] } }
  : {};

export default defineConfig({
  testDir: './tests',
  fullyParallel: false, // the demo app keeps state in memory, so specs reset it and run serially
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/playwright-html', open: 'never' }],
    ['junit', { outputFile: 'reports/playwright-junit.xml' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: process.env.PW_VIDEO === 'off' ? 'off' : 'retain-on-failure',
    testIdAttribute: 'data-testid',
  },
  projects: [
    { name: 'api', testDir: './tests/api', use: { browserName: 'chromium', ...chromiumLaunch } },
    { name: 'desktop-chromium', testDir: './tests/web', use: { ...devices['Desktop Chrome'], ...chromiumLaunch } },
    { name: 'desktop-firefox', testDir: './tests/web', use: { ...devices['Desktop Firefox'] } },
    { name: 'mobile-chrome', testDir: './tests/web', grep: /@mobile/, use: { ...devices['Pixel 7'], ...chromiumLaunch } },
    { name: 'mobile-safari', testDir: './tests/web', grep: /@mobile/, use: { ...devices['iPhone 14'] } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'node app/server.js',
        url: `${BASE_URL}/health`,
        reuseExistingServer: !process.env.CI,
        env: { PORT: String(PORT), NODE_ENV: 'test' },
      },
  outputDir: 'reports/test-results',
});
