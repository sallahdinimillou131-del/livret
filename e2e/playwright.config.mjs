// Playwright configuration for Livret browser & responsive QA.
// Execute on a machine or CI runner with Node 22+, @playwright/test, and Chromium installed.
// Usage: npx playwright test --config=e2e/playwright.config.mjs

const baseURL = process.env.LIVRET_BASE_URL || 'http://127.0.0.1:4173';

export default {
  testDir: '.',
  testMatch: /.*\.spec\.mjs/,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: '../docs/playwright-report', open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: {
        browserName: 'chromium',
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'mobile-chrome',
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
};
