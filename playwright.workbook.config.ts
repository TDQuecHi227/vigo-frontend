import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';
import { resolve } from 'node:path';

const runDirectory = process.env.E2E_WORKBOOK_RUN_DIR || resolve('.qa.local/workbook-run/runs', new Date().toISOString().replace(/[:.]/g, '-'));
process.env.E2E_WORKBOOK_RUN_DIR = runDirectory;

export default defineConfig({
  ...base,
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  outputDir: resolve(runDirectory, 'test-results'),
  reporter: [['list'], ['html', { outputFolder: resolve(runDirectory, 'report'), open: 'never' }], ['./e2e/workbook/reporter.ts']],
  use: { ...base.use, trace: 'off', screenshot: 'only-on-failure' },
  projects: [
    { name: 'setup', testMatch: 'auth.setup.ts', teardown: 'cleanup', use: { trace: 'off', screenshot: 'off' } },
    { name: 'cleanup', testMatch: 'auth.teardown.ts', use: { trace: 'off', screenshot: 'off' } },
    { name: 'workbook-chrome', testMatch: 'workbook/sheets.spec.ts', dependencies: ['setup'], use: { ...devices['Desktop Chrome'], channel: 'chrome', headless: false, launchOptions: { slowMo: Number(process.env.E2E_SLOW_MO_MS || 0) } } },
  ],
});
