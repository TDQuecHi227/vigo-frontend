import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import { credentials } from '../support/env';
import { apiURL, type TestSession } from '../support/session';
import { type BookContext, type Handler } from './context';

export const authBlocks: Record<string, string> = {
  'VIGO-AUTH-010': 'Cần tài khoản dùng một lần có thể đổi mật khẩu/thu hồi phiên; không thay mật khẩu của ba tài khoản đang được dùng chung cho toàn bộ đợt test.',
  'VIGO-AUTH-011': 'Cần tài khoản dùng một lần để xác minh đổi mật khẩu không làm thay đổi credential, kể cả khi phát hiện lỗi phân quyền.',
  'VIGO-AUTH-013': 'Chưa có hộp thư thử nghiệm đọc được để nhận và sử dụng link đặt lại mật khẩu.',
  'VIGO-AUTH-014': 'Chưa có quyền đối chiếu mailbox và dữ liệu reset token của email chưa đăng ký; không kết luận từ thông báo UI đơn lẻ.',
  'VIGO-AUTH-015': 'Chưa có link đặt lại đã hết hạn hợp lệ hoặc clock fixture phía backend.',
  'VIGO-AUTH-016': 'Chưa có tài khoản/hộp thư dùng một lần để hoàn tất reset rồi thử dùng lại token.',
  'VIGO-AUTH-017': 'Chưa có link đặt lại thật từ hộp thư test để sửa đúng một ký tự và đối chiếu credential.',
  'VIGO-AUTH-020': 'Chưa có refresh token thực sự hết hạn hoặc cấu hình TTL/clock test; token bị thu hồi không được coi là token hết hạn.',
};

export async function loginAPI(c: BookContext) {
  const response = await c.request.post(apiURL('/auth/login'), { data: credentials('organizer'), headers: { 'User-Agent': 'ViGo-Workbook-Isolated' } });
  expect(response.status()).toBe(200);
  const session = (await response.json()).data as TestSession;
  c.sessions.push(session);
  return session;
}
async function logoutUI(page: Page, name: string) {
  if (new URL(page.url()).pathname !== '/home') await page.locator('header a[href="/home"]').first().click();
  const escape = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await page.getByRole('banner').getByRole('button', { name: new RegExp(escape) }).click();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/(?:login)?(?:\?.*)?$/);
  expect(await page.evaluate(() => localStorage.getItem('vigo_access_token') === null && localStorage.getItem('vigo_refresh_token') === null)).toBe(true);
}
async function aging(c: BookContext) {
  const file = '.qa.local/workbook-run/aging.json';
  mkdirSync('.qa.local/workbook-run', { recursive: true });
  if (!existsSync(file)) {
    const response = await c.request.post(apiURL('/auth/login'), { data: credentials('organizer'), headers: { 'User-Agent': 'ViGo-Workbook-Expiry-Fixture' } });
    expect(response.status()).toBe(200);
    const session = (await response.json()).data as TestSession;
    writeFileSync(file, JSON.stringify({ session, originalAccessToken: session.accessToken }), { mode: 0o600 });
  }
  const record = JSON.parse(readFileSync(file, 'utf8')) as { session: TestSession; originalAccessToken: string };
  const exp = JSON.parse(Buffer.from(record.originalAccessToken.split('.')[1], 'base64url').toString()).exp * 1000;
  if (exp > Date.now()) c.block(`Đang chờ access token do backend thật cấp hết hạn; chạy lại case sau ${Math.ceil((exp - Date.now()) / 60_000)} phút. Không giả mạo token hết hạn.`);
  return { record, file };
}

export const auth: Record<string, Handler> = {
  'VIGO-AUTH-001': async (c) => {
    const { page, session } = await c.loginUI();
    await expect(page.getByRole('heading', { name: /Chuyến Đi Của Bạn/i })).toBeVisible();
    await page.reload(); await expect(page).toHaveURL(/\/home$/);
    expect(await page.evaluate((id) => JSON.parse(localStorage.getItem('vigo_user_info') || 'null')?.id === id, session.user.id)).toBe(true);
    c.note('Đăng nhập qua form thành công; danh sách và tài khoản giữ đúng sau reload.');
  },
  'VIGO-AUTH-002': async (c) => {
    const page = await c.anonymousPage(); await page.goto('/login');
    await page.getByLabel('Email', { exact: true }).fill(credentials('organizer').email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(`Wrong-${randomUUID()}`);
    const result = page.waitForResponse((r) => r.url().endsWith('/auth/login') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); expect((await result).status()).toBe(401);
    await expect(page.getByRole('alert')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('vigo_access_token') === null)).toBe(true);
    await page.goto('/home'); await expect(page).toHaveURL(/\/login$/);
    c.note('Sai mật khẩu: 401, có lỗi trên form, không có token và không truy cập được /home.');
  },
  'VIGO-AUTH-003': async (c) => {
    const page = await c.anonymousPage(); await page.goto('/login');
    await page.getByLabel('Email', { exact: true }).fill(`e2e-${randomUUID()}@example.test`);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(`Wrong-${randomUUID()}`);
    const result = page.waitForResponse((r) => r.url().endsWith('/auth/login') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); expect((await result).status()).toBe(401);
    await expect(page.getByRole('alert')).toContainText('Email hoặc mật khẩu không đúng');
    await page.goto('/home'); await expect(page).toHaveURL(/\/login$/);
    c.note('Email ngẫu nhiên chưa đăng ký bị từ chối, không tạo phiên và không tiết lộ tài khoản.');
  },
  'VIGO-AUTH-004': async (c) => {
    const page = await c.anonymousPage(); await page.goto('/login'); let sent = 0;
    page.on('request', (r) => { if (r.url().endsWith('/auth/login') && r.method() === 'POST') sent++; });
    for (const email of ['abc@', 'abc', 'a b@x.com']) {
      await page.getByLabel('Email', { exact: true }).fill(email); await page.getByLabel('Mật khẩu', { exact: true }).fill('InputOnly!2026');
      await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); await expect(page.getByText('Email không đúng định dạng.', { exact: true })).toBeVisible();
    }
    expect(sent).toBe(0); expect(await page.evaluate(() => localStorage.getItem('vigo_access_token') === null)).toBe(true);
    c.note('Cả ba biến thể email lỗi bị chặn tại form; không gửi login hoặc tạo phiên.');
  },
  'VIGO-AUTH-005': async (c) => {
    const page = await c.anonymousPage(); await page.goto('/login');
    for (const [email, password] of [['', 'InputOnly!2026'], ['input@example.test', ''], ['', '']]) {
      await page.getByLabel('Email', { exact: true }).fill(email); await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
      await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
      if (!email) await expect(page.getByText('Vui lòng nhập email.', { exact: true })).toBeVisible();
      if (!password) await expect(page.getByText('Vui lòng nhập mật khẩu.', { exact: true })).toBeVisible();
      await expect(page).toHaveURL(/\/login$/);
    }
    expect(await page.evaluate(() => localStorage.getItem('vigo_access_token') === null)).toBe(true); c.note('Ba tổ hợp thiếu trường đều có thông báo đúng, không tạo phiên.');
  },
  'VIGO-AUTH-018': async (c) => {
    const { record, file } = await aging(c);
    const response = await c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: record.session.refreshToken } });
    expect(response.status()).toBe(200); const session = (await response.json()).data as TestSession;
    writeFileSync(file, JSON.stringify({ ...record, session }), { mode: 0o600 });
    const me = await c.request.get(apiURL('/auth/me'), { headers: { Authorization: `Bearer ${session.accessToken}` } }); expect(me.status()).toBe(200);
    expect((await me.json()).data.id === record.session.user.id).toBe(true); c.note('Access token thật đã hết hạn; refresh còn hiệu lực cấp token mới đọc đúng tài khoản.');
  },
  'VIGO-AUTH-019': async (c) => {
    const s = await loginAPI(c);
    const first = await c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: s.refreshToken } }); expect(first.status()).toBe(200);
    const r2 = (await first.json()).data as TestSession; c.sessions.push(r2); expect(r2.refreshToken !== s.refreshToken).toBe(true);
    expect((await c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: s.refreshToken } })).status()).toBe(401);
    const second = await c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: r2.refreshToken } }); expect(second.status()).toBe(200); c.sessions.push((await second.json()).data);
    c.note('R1 được thay mới, dùng lại R1 bị 401; R2 tiếp tục theo cơ chế rotate của backend.');
  },
  'VIGO-AUTH-021': async (c) => {
    const s = await loginAPI(c);
    const responses = await Promise.all([0, 1].map(() => c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: s.refreshToken } })));
    expect(responses.map((r) => r.status()).sort()).toEqual([200, 401]);
    const winner = responses.find((r) => r.ok())!; const session = (await winner.json()).data as TestSession; c.sessions.push(session);
    expect((await c.request.get(apiURL('/auth/me'), { headers: { Authorization: `Bearer ${session.accessToken}` } })).status()).toBe(200);
    c.note('Hai refresh cùng R1 đồng thời: đúng một 200, một 401; token thắng vẫn hợp lệ.');
  },
  'VIGO-AUTH-022': async (c) => {
    const { page, session } = await c.loginUI(); await logoutUI(page, session.user.displayName);
    await page.goto('/home'); await expect(page).toHaveURL(/\/login$/);
    const response = await c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: session.refreshToken } });
    c.note(`Logout bằng nút UI, localStorage đã xóa; dùng refresh token cũ trả HTTP ${response.status()}.`);
    if (response.ok()) c.sessions.push((await response.json()).data);
    expect(response.status(), 'Refresh token của phiên đã logout phải bị thu hồi').toBe(401);
  },
  'VIGO-AUTH-023': async (c) => {
    const s = await loginAPI(c); const headers = { Authorization: `Bearer ${s.accessToken}` };
    expect((await c.request.post(apiURL('/auth/logout'), { headers })).status()).toBe(200);
    expect([401, 404]).toContain((await c.request.post(apiURL('/auth/logout'), { headers })).status());
    expect((await c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: s.refreshToken } })).status()).toBe(401); c.note('Logout lần đầu 200, lặp bị từ chối có kiểm soát; refresh cũ không còn hiệu lực.');
  },
  'VIGO-AUTH-024': async (c) => { const me = await c.json<{ data: { id: string } }>('organizer', 'GET', '/auth/me'); expect(me.data.id).toBe(c.user('organizer')); },
  'VIGO-AUTH-025': async (c) => {
    await c.json('organizer', 'GET', '/auth/me'); const r = await c.request.get(apiURL('/auth/me')); expect(r.status()).toBe(401);
    expect(/accessToken|refreshToken|displayName|stackTrace/i.test(await r.text())).toBe(false); c.note('Đối chứng token thật 200; bỏ Authorization bị 401, không trả dữ liệu riêng.');
  },
  'VIGO-AUTH-026': async (c) => { const { record } = await aging(c); const r = await c.request.get(apiURL('/auth/me'), { headers: { Authorization: `Bearer ${record.originalAccessToken}` } }); expect(r.status()).toBe(401); c.note('JWT nguyên gốc backend cấp đã hết hạn được từ chối 401.'); },
  'VIGO-AUTH-027': async (c) => {
    const s = await loginAPI(c); const parts = s.accessToken.split('.');
    for (const index of [1, 2]) { const changed = [...parts]; changed[index] = (changed[index][0] === 'A' ? 'B' : 'A') + changed[index].slice(1); expect((await c.request.get(apiURL('/auth/me'), { headers: { Authorization: `Bearer ${changed.join('.')}` } })).status()).toBe(401); }
    c.note('Sửa payload và chữ ký của token thật: cả hai bị từ chối 401.');
  },
  'VIGO-AUTH-028': async (c) => { for (const Authorization of ['Bearer', 'Bearer not-a-jwt']) { const r = await c.request.get(apiURL('/auth/me'), { headers: { Authorization } }); expect(r.status()).toBe(401); expect(/stackTrace|java\.lang|accessToken/i.test(await r.text())).toBe(false); } c.note('Bearer rỗng và JWT sai cấu trúc bị từ chối, không lộ lỗi nội bộ.'); },
  'VIGO-AUTH-029': async (c) => { const r = await c.raw('organizer', 'GET', '/admin/users'); expect(r.status()).toBe(403); },
  'VIGO-AUTH-030': async (c) => { const session = await c.admin(); const response = await c.request.get(apiURL('/admin/users'), { headers: { Authorization: `Bearer ${session.accessToken}` } }); expect(response.status()).toBe(200); expect(/passwordHash|accessToken|refreshToken/.test(await response.text())).toBe(false); c.note('Admin thật đăng nhập và đọc danh sách quản trị, không có password hash/token trong response.'); },
  'VIGO-AUTH-031': async (c) => {
    const me = await c.json<{ data: { id: string; displayName: string; systemRole: string } }>('organizer', 'GET', '/auth/me');
    await c.raw('organizer', 'PATCH', '/users/me', { displayName: me.data.displayName, role: 'ADMIN', systemRole: 'ADMIN' });
    const after = await c.json<{ data: { systemRole: string } }>('organizer', 'GET', '/auth/me'); expect(after.data.systemRole).toBe(me.data.systemRole);
    expect((await c.raw('organizer', 'GET', '/admin/users')).status()).toBe(403); c.note('Payload role=ADMIN không nâng quyền; tên giữ nguyên; API quản trị vẫn 403.');
  },
  'VIGO-AUTH-032': async (c) => { const other = await c.newTrip({ owner: 'member' }); expect((await c.raw('organizer', 'GET', `/trips/${other.id}`)).status()).toBe(403); },
  'VIGO-AUTH-033': async (c) => {
    for (const email of ["' OR 1=1 --", '{"$ne":null}']) { const r = await c.request.post(apiURL('/auth/login'), { data: { email, password: 'InjectionInputOnly!2026' } }); expect([400, 401]).toContain(r.status()); expect(/accessToken|refreshToken|stackTrace|java\.lang/i.test(await r.text())).toBe(false); } c.note('Hai chuỗi chèn truy vấn bị chặn, không cấp token/stacktrace.');
  },
};
