import { test, expect } from '@playwright/test';
import { credentials } from '../support/env';
import { apiURL, type TestSession } from '../support/session';

// Login request bodies contain a password. Do not record network traces for this file.
test.use({ trace: 'off' });

test('VIGO-AUTH-001 | real UI login creates the correct session and survives reload', async ({ page, request }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-AUTH-001|full' });
  const account = credentials('organizer');
  let session: TestSession | undefined;
  try {
    await page.goto('/login');
    await page.getByLabel('Email', { exact: true }).fill(account.email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(account.password);
    const result = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith('/auth/login'));
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    const response = await result;
    expect(response.status()).toBe(200);
    session = (await response.json()).data;
    expect(Boolean(session?.accessToken && session?.user?.email === account.email)).toBe(true);
    await expect(page).toHaveURL(/\/home$/);
    const identity = await page.evaluate(() => JSON.parse(localStorage.getItem('vigo_user_info') || 'null')?.email);
    expect(identity === account.email).toBe(true);
    const trips = page.waitForResponse((response) => response.request().method() === 'GET' && /\/api\/trips\?/.test(response.url()));
    await page.reload();
    expect((await trips).status()).toBe(200);
    await expect(page).toHaveURL(/\/home$/);
    expect(await page.evaluate((email) => JSON.parse(localStorage.getItem('vigo_user_info') || 'null')?.email === email, account.email)).toBe(true);
  } finally {
    if (session?.accessToken) await request.post(apiURL('/auth/logout'), { headers: { Authorization: `Bearer ${session.accessToken}` } });
  }
});
