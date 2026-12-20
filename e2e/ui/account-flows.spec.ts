import { randomUUID } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import { credentials, type TestRole } from '../support/env';
import { apiURL, type TestSession } from '../support/session';

// Actual passwords and refresh responses must not be included in network traces.
test.use({ trace: 'off' });
let sessions: TestSession[] = [];
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test.beforeEach(() => { sessions = []; });
test.afterEach(async ({ request }) => {
  for (const session of sessions) {
    await request.post(apiURL('/auth/logout'), { headers: { Authorization: `Bearer ${session.accessToken}` } });
  }
});

async function uiLogin(page: Page, role: TestRole, emailVariant?: string) {
  const account = credentials(role);
  await page.goto('/login');
  await page.bringToFront();
  await page.evaluate((title) => { document.title = title; }, `ViGo | ${test.info().title}`);
  await page.getByLabel('Email', { exact: true }).fill(emailVariant || account.email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(account.password);
  const result = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith('/auth/login'));
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  const response = await result;
  expect(response.status()).toBe(200);
  const session = (await response.json()).data as TestSession;
  expect(Boolean(session?.accessToken && session?.refreshToken)).toBe(true);
  sessions.push(session);
  await expect(page).toHaveURL(/\/home$/);
  return session;
}

async function uiLogout(page: Page, session: TestSession) {
  await page.goto('/home');
  await page.getByRole('banner').getByRole('button', { name: new RegExp(escapeRegExp(session.user.displayName)) }).click();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/(?:login)?(?:\?.*)?$/);
  expect(await page.evaluate(() => localStorage.getItem('vigo_access_token') === null && localStorage.getItem('vigo_refresh_token') === null)).toBe(true);
}

test('VIGO-AUTH-002 / VIGO-UI-001 | lỗi bắt buộc và sai mật khẩu hiển thị trên form', async ({ page }) => {
  test.info().annotations.push(
    { type: 'case', description: 'VIGO-AUTH-002|full' },
    { type: 'case', description: 'VIGO-UI-001|full' },
  );
  await page.goto('/login');
  await test.step('Gửi form trống và kiểm tra lỗi từng trường', async () => {
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByText('Vui lòng nhập email.', { exact: true })).toBeVisible();
    await expect(page.getByText('Vui lòng nhập mật khẩu.', { exact: true })).toBeVisible();
  });
  await test.step('Nhập một mật khẩu sai, kiểm tra từ chối và không tạo phiên', async () => {
    await page.getByLabel('Email', { exact: true }).fill(credentials('organizer').email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(`E2E-Wrong-${randomUUID()}`);
    const result = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith('/auth/login'));
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    expect((await result).status()).toBe(401);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem('vigo_access_token') === null)).toBe(true);
  });
});

test('VIGO-AUTH-003 | email chưa đăng ký bị từ chối qua giao diện', async ({ page }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-AUTH-003|full' });
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(`e2e-unregistered-${randomUUID()}@example.test`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(`E2E-Unused-${randomUUID()}`);
  const result = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith('/auth/login'));
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  expect((await result).status()).toBe(401);
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('vigo_access_token') === null)).toBe(true);
});

test('VIGO-AUTH-006 | email viết hoa và khoảng trắng vẫn đăng nhập đúng tài khoản', async ({ page }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-AUTH-006|full' });
  const email = credentials('organizer').email;
  for (const variant of [email.toUpperCase(), `  ${email}  `]) {
    const session = await uiLogin(page, 'organizer', variant);
    expect(session.user.email.toLowerCase() === email.toLowerCase()).toBe(true);
    await uiLogout(page, session);
  }
});

test('VIGO-AUTH-022 | đăng xuất trên UI phải thu hồi phiên và refresh token', async ({ page, request }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-AUTH-022|full' });
  const session = await uiLogin(page, 'organizer');
  await uiLogout(page, session);
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  const refresh = await request.post(apiURL('/auth/refresh'), { data: { refreshToken: session.refreshToken } });
  if (refresh.ok()) {
    // Keep cleanup able to revoke the rotated session even if this assertion fails.
    const rotated = (await refresh.json()).data as TestSession;
    if (rotated?.accessToken) sessions.push(rotated);
  }
  expect(refresh.status(), 'UI logout must revoke the refresh token on the backend').toBe(401);
});

test('VIGO-UI-004 | đổi tài khoản không hiển thị dữ liệu riêng của tài khoản trước', async ({ page, request }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-UI-004|full' });
  const owner = await uiLogin(page, 'organizer');
  const ownerTrips = await request.get(apiURL('/trips?page=0&size=50'), { headers: { Authorization: `Bearer ${owner.accessToken}` } });
  expect(ownerTrips.status()).toBe(200);
  const owned = (await ownerTrips.json()).content as Array<{ id: string; name: string }>;
  await uiLogout(page, owner);
  const member = await uiLogin(page, 'member');
  const memberTrips = await request.get(apiURL('/trips?page=0&size=50'), { headers: { Authorization: `Bearer ${member.accessToken}` } });
  expect(memberTrips.status()).toBe(200);
  const shared = (await memberTrips.json()).content as Array<{ id: string }>;
  const privateTrip = owned.find((trip) => !shared.some((visible) => visible.id === trip.id));
  test.skip(!privateTrip, 'No existing organizer-only trip is available for the account-switch check.');
  if (!privateTrip) return;
  // Return to A, view its private trip, then exercise the complete logout/switch path.
  await uiLogout(page, member);
  const ownerAgain = await uiLogin(page, 'organizer');
  await page.goto(`/trips/${privateTrip.id}`);
  await expect(page.getByRole('banner').getByText(privateTrip.name, { exact: true })).toBeVisible();
  await uiLogout(page, ownerAgain);
  const memberAgain = await uiLogin(page, 'member');
  await page.goBack();
  await page.reload();
  await page.goto('/home');
  await expect(page.getByRole('link', { name: privateTrip.name, exact: true })).toHaveCount(0);
  const denied = await request.get(apiURL(`/trips/${privateTrip.id}`), { headers: { Authorization: `Bearer ${memberAgain.accessToken}` } });
  expect(denied.status()).toBe(403);
  expect(await page.evaluate((id) => JSON.parse(localStorage.getItem('vigo_user_info') || 'null')?.id === id, memberAgain.user.id)).toBe(true);
});
