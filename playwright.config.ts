import { defineConfig, devices } from '@playwright/test';
import { e2eEnv } from './e2e/support/env';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: 45_000,
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['./e2e/support/caseReporter.ts'],
  ],
  use: {
    baseURL: e2eEnv.baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    { name: 'setup', testMatch: 'auth.setup.ts', teardown: 'cleanup', use: { trace: 'off', screenshot: 'off' } },
    { name: 'cleanup', testMatch: 'auth.teardown.ts', use: { trace: 'off', screenshot: 'off' } },
    { name: 'public-chromium', testMatch: 'public/**/*.spec.ts', use: { ...devices['Desktop Chrome'] } },
    { name: 'chromium', testMatch: 'authenticated/**/*.spec.ts', dependencies: ['setup'], use: { ...devices['Desktop Chrome'] } },
    {
      name: 'chrome-ui',
      testMatch: ['public/auth-validation.spec.ts', 'public/login.spec.ts', 'authenticated/trip-ui.spec.ts', 'ui/**/*.spec.ts'],
      dependencies: ['setup'],
      timeout: 90_000,
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        headless: false,
        launchOptions: { slowMo: Number(process.env.E2E_SLOW_MO_MS || 500) },
      },
    },
    { name: 'firefox', dependencies: ['setup'], use: { ...devices['Desktop Firefox'] } },
    { name: 'edge', dependencies: ['setup'], use: { ...devices['Desktop Edge'], channel: 'msedge' } },
  ],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
    url: e2eEnv.baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
