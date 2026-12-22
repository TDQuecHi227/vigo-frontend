import { defineConfig, devices } from '@playwright/test';
import base from '../playwright.config';

export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: 'public/email-verification.spec.ts',
  outputDir: '../.qa.local/email-verification/results',
  reporter: [['list'], ['html', { outputFolder: '.qa.local/email-verification/report', open: 'never' }]],
  projects: [{ name: 'email-verification-chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome', headless: false } }],
});
