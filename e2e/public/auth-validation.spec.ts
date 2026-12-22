import { test, expect } from '@playwright/test';

test('VIGO-AUTH-004 | malformed email variants are rejected without creating a session', async ({ page }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-AUTH-004|full' });
  let logins = 0;
  page.on('request', (request) => { if (request.method() === 'POST' && request.url().endsWith('/auth/login')) logins++; });
  await page.goto('/login');
  for (const email of ['abc@', 'abc', 'a b@x.com']) {
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill('NotARealPassword!2026');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByText('Email không đúng định dạng.', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('vigo_access_token') === null)).toBe(true);
    await expect(page).toHaveURL(/\/login$/);
  }
  expect(logins).toBe(0);
});

test('VIGO-AUTH-005 | every missing-field combination remains on login without a session', async ({ page }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-AUTH-005|full' });
  await page.goto('/login');
  for (const fields of [
    { email: '', password: 'NotARealPassword!2026', emailError: true, passwordError: false },
    { email: 'input-only@example.test', password: '', emailError: false, passwordError: true },
    { email: '', password: '', emailError: true, passwordError: true },
  ]) {
    await page.getByLabel('Email', { exact: true }).fill(fields.email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(fields.password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    if (fields.emailError) await expect(page.getByText('Vui lòng nhập email.', { exact: true })).toBeVisible();
    if (fields.passwordError) await expect(page.getByText('Vui lòng nhập mật khẩu.', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem('vigo_access_token') === null)).toBe(true);
  }
});

for (const width of [360, 768, 1440]) {
  test(`VIGO-UI-007 (partial) | login fits a ${width}px viewport`, async ({ page }) => {
    test.info().annotations.push({ type: 'case', description: 'VIGO-UI-007|partial' });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/login');
    await expect(page.getByRole('dialog')).toBeVisible();
    const submit = page.getByRole('button', { name: 'Đăng nhập', exact: true });
    await expect(submit).toBeVisible();
    await submit.scrollIntoViewIfNeeded();
    const box = await submit.boundingBox();
    expect(Boolean(box && box.width > 0 && box.x >= 0 && box.x + box.width <= width + 1)).toBe(true);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow, 'Unexpected horizontal page overflow').toBe(false);
  });
}
