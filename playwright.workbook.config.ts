import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  ...base,
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }], ['./e2e/workbook/reporter.ts']],
  use: { ...base.use, trace: 'off', screenshot: 'only-on-failure' },
  projects: [
    { name: 'setup', testMatch: 'auth.setup.ts', teardown: 'cleanup', use: { trace: 'off', screenshot: 'off' } },
    { name: 'cleanup', testMatch: 'auth.teardown.ts', use: { trace: 'off', screenshot: 'off' } },
    { name: 'workbook-chrome', testMatch: 'workbook/sheets.spec.ts', dependencies: ['setup'], use: { ...devices['Desktop Chrome'], channel: 'chrome', headless: false, launchOptions: { slowMo: 200 } } },
  ],
});
