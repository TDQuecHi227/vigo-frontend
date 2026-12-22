import { expect, test, type Page } from '@playwright/test';

const email = 'otp-ui@example.test';
const user = { id: '111111111111111111111111', displayName: 'ViGo OTP test', email, status: 'PENDING_VERIFICATION', authProvider: 'LOCAL', systemRole: 'USER' };
const ok = (message = 'Yêu cầu thành công', data: unknown = null) => ({ success: true, code: null, message, data });
const digit = (page: Page, n = 1) => page.getByLabel(`Chữ số ${n} của mã xác nhận`, { exact: true });
const submit = (page: Page) => page.getByRole('button', { name: 'Xác minh email', exact: true });

// These are UI contract tests. Requests are intercepted; no account/email is created.
test.beforeEach(async ({ page }) => {
  await page.route('**/auth/register', route => route.fulfill({ status: 201, json: ok('Đã đăng ký. Vui lòng xác minh email', user) }));
});

async function register(page: Page) {
  await page.goto('/register?template=otp-template');
  await page.getByLabel('Họ và tên', { exact: true }).fill(user.displayName);
  await page.getByLabel('Email', { exact: true }).fill('OTP-UI@example.test');
  for (const label of ['Mật khẩu', 'Nhập lại mật khẩu']) await page.getByLabel(label, { exact: true }).fill('UiOnlyPassword!2026');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await expect(page).toHaveURL(/\/verify-email\?template=otp-template$/);
  await expect(page.getByLabel('Email đã đăng ký', { exact: true })).toHaveValue(email);
}

test('registration leads to six-digit verification; correct payload preserves leading zero and no session is issued', async ({ page }) => {
  let body: unknown; let verifyRequests = 0;
  await page.route('**/auth/verify-email', route => { body = route.request().postDataJSON(); verifyRequests++; return route.fulfill({ json: ok('Đã xác minh email. Bạn có thể đăng nhập') }); });
  await register(page);
  expect(verifyRequests).toBe(0);
  await expect(page.getByRole('group', { name: 'Mã xác nhận', exact: true }).getByRole('textbox')).toHaveCount(6);
  // Filling a complete value also covers the one-time-code autofill path, including 0.
  await digit(page).fill('042731');
  await expect(digit(page)).toHaveValue('0'); await expect(digit(page, 6)).toHaveValue('1');
  await submit(page).click();
  await expect(page.getByRole('heading', { name: 'Email đã được xác minh!', exact: true })).toBeVisible();
  expect(body).toEqual({ email, code: '042731' }); expect(verifyRequests).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem('vigo_access_token'))).toBeNull();
  const persisted = await page.evaluate(() => sessionStorage.getItem('vigo_email_verification'));
  expect(persisted).not.toContain('042731'); expect(persisted).not.toContain('UiOnlyPassword');
  await page.getByRole('link', { name: 'Đăng nhập ngay', exact: true }).click();
  await expect(page).toHaveURL(/\/login\?template=otp-template$/);
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(email);
  await expect(page.getByLabel('Mật khẩu', { exact: true })).toHaveValue('');
});

test('resend cooldown survives reload; a resend uses email only and clears the old OTP', async ({ page }) => {
  await page.clock.install(); let resends = 0; let body: unknown;
  await page.route('**/auth/resend-verification', route => { resends++; body = route.request().postDataJSON(); return route.fulfill({ json: ok('Nếu tài khoản đủ điều kiện, email hướng dẫn sẽ được gửi') }); });
  await register(page);
  await expect(page.getByRole('button', { name: 'Gửi lại mã sau 60s', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: /Gửi lại mã sau/ })).toBeDisabled();
  await page.clock.fastForward(30_000); await page.reload();
  await expect(page.getByRole('button', { name: /Gửi lại mã sau/ })).toBeDisabled(); expect(resends).toBe(0);
  await page.clock.fastForward(31_000);
  await digit(page).fill('654321');
  await page.getByRole('button', { name: 'Gửi lại mã xác nhận', exact: true }).click();
  await expect(page.getByText(/Đã tiếp nhận yêu cầu\. Nếu tài khoản đủ điều kiện/)).toBeVisible();
  expect(resends).toBe(1); expect(body).toEqual({ email });
  await expect(page.getByRole('button', { name: 'Gửi lại mã sau 60s', exact: true })).toBeDisabled();
  await expect(digit(page)).toHaveValue(''); await expect(page.getByRole('button', { name: /Gửi lại mã sau/ })).toBeDisabled();
});

test('direct email link has editable email, validates all fields and never auto-verifies a legacy token', async ({ page }) => {
  let calls = 0; await page.route('**/auth/verify-email', route => { calls++; return route.fulfill({ json: ok() }); });
  await page.goto('/verify-email#token=obsolete-example');
  await expect(page.getByRole('heading', { name: 'Xác minh email của bạn', exact: true })).toBeVisible(); expect(calls).toBe(0);
  await submit(page).click(); await expect(page.getByText('Vui lòng nhập email.', { exact: true })).toBeVisible(); await expect(page.getByText('Vui lòng nhập đủ 6 chữ số của mã xác nhận.', { exact: true })).toBeVisible();
  await page.getByLabel('Email đã đăng ký', { exact: true }).fill(email); await digit(page).fill('123'); await submit(page).click(); expect(calls).toBe(0);
});

test('invalid or expired code remains an error and supports a retry without a session', async ({ page }) => {
  let tries = 0;
  await page.route('**/auth/verify-email', route => {
    tries++;
    return route.fulfill(tries === 1
      ? { status: 400, json: { success: false, code: 'INVALID_OR_EXPIRED_CODE', message: 'Mã xác minh không hợp lệ, đã hết hạn hoặc đã vượt quá số lần thử', data: null } }
      : { json: ok() });
  });
  await page.goto('/verify-email'); await page.getByLabel('Email đã đăng ký', { exact: true }).fill(email); await digit(page).fill('111111'); await submit(page).click();
  await expect(page.getByRole('alert')).toContainText('Mã xác minh không hợp lệ'); await expect(page.getByRole('link', { name: 'Đăng nhập ngay', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('vigo_access_token'))).toBeNull();
  await digit(page).fill('042731'); await submit(page).click(); await expect(page.getByRole('heading', { name: 'Email đã được xác minh!', exact: true })).toBeVisible(); expect(tries).toBe(2);
});

test('EMAIL_NOT_VERIFIED on login offers verification for the submitted email and keeps navigation context', async ({ page }) => {
  await page.route('**/auth/login', route => route.fulfill({ status: 403, json: { success: false, code: 'EMAIL_NOT_VERIFIED', message: 'Vui lòng xác minh email trước khi đăng nhập', data: null } }));
  await page.goto('/login?template=otp-template'); await page.getByLabel('Email', { exact: true }).fill(email); await page.getByLabel('Mật khẩu', { exact: true }).fill('UiOnlyPassword!2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Vui lòng xác minh email trước khi đăng nhập');
  await page.getByRole('link', { name: 'Tiếp tục xác minh email', exact: true }).click();
  await expect(page).toHaveURL(/\/verify-email\?template=otp-template$/); await expect(page.getByLabel('Email đã đăng ký', { exact: true })).toHaveValue(email);
  await expect(page.getByRole('button', { name: 'Gửi lại mã xác nhận', exact: true })).toBeEnabled();
});

test('verification loading prevents duplicate requests and a network failure can be retried', async ({ page }) => {
  let calls = 0; let release: () => void = () => undefined;
  await page.route('**/auth/verify-email', async route => { calls++; await new Promise<void>(resolve => { release = resolve; }); await route.abort('failed'); });
  await page.goto('/verify-email'); await page.getByLabel('Email đã đăng ký', { exact: true }).fill(email); await digit(page).fill('042731'); await submit(page).click();
  await expect(submit(page)).toBeDisabled(); await expect(page.getByLabel('Email đã đăng ký', { exact: true })).toBeDisabled(); await expect(digit(page)).toBeDisabled();
  expect(calls).toBe(1); release();
  await expect(page.getByRole('alert')).toContainText('Chưa thể kết nối'); await expect(submit(page)).toBeEnabled();
});

for (const width of [320, 768, 1440]) {
  test(`verification and pasted OTP fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 }); await page.goto('/verify-email');
    await expect(page.getByRole('dialog')).toBeVisible();
    await digit(page).evaluate(input => {
      const clipboardData = new DataTransfer(); clipboardData.setData('text', '042731'); input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
    });
    await expect(digit(page)).toHaveValue('0'); await expect(digit(page, 6)).toHaveValue('1');
    for (let n = 1; n <= 6; n++) { const box = await digit(page, n).boundingBox(); expect(box).toBeTruthy(); expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
    await page.screenshot({ path: `.qa.local/email-verification/verify-email-${width}.png`, fullPage: true });
  });
}
