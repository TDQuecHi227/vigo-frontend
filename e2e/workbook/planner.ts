import { expect, type Page } from '@playwright/test';
import { credentials } from '../support/env';
import { readSession } from '../support/session';
import { type BookContext, type Handler, type Trip, type Item } from './context';

export const plannerBlocks: Record<string, string> = {
  'VIGO-UI-003': 'Chưa có phiên mà cả access token và refresh token đều hết hạn thật; phiên bị thu hồi không tương đương tiền điều kiện này.',
};
export async function addForm(c: BookContext, trip: Trip, dayIndex = 0) {
  const days = await c.days(trip); const page = await c.showTrip(trip);
  const day = page.locator(`[data-day-id="${days[dayIndex].id}"]`);
  await day.getByTitle('Tùy chọn ngày', { exact: true }).click();
  await day.getByRole('button', { name: 'Thêm hoạt động chi tiết', exact: true }).click();
  const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
  return { page, dialog, day: days[dayIndex] };
}
export async function commentPanel(page: Page, item: Item) {
  await page.locator(`#timeline-item-${item.id}`).getByTitle('Xem & gửi bình luận cho hoạt động này', { exact: true }).click();
  await expect(page.locator('#focused-item-comments')).toBeVisible();
  return page.locator('#focused-item-comments');
}
export async function createForm(c: BookContext, page: Page) {
  await page.goto('/home'); await page.getByRole('button', { name: /Tạo chuyến đi/i }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên chuyến đi', { exact: true }).fill(c.tag);
  await dialog.getByPlaceholder('Nhập thành phố (VD: Vũng Tàu, Đà Nẵng, Nha Trang...)').fill('Đà Lạt');
  const start = new Date(); start.setUTCDate(start.getUTCDate() + 7); const end = new Date(start); end.setUTCDate(end.getUTCDate() + 2);
  await dialog.getByLabel('Ngày bắt đầu', { exact: true }).fill(start.toISOString().slice(0, 10));
  await dialog.getByLabel('Ngày kết thúc', { exact: true }).fill(end.toISOString().slice(0, 10));
  return dialog;
}
export const ui: Record<string, Handler> = {
  'VIGO-UI-001': async (c) => {
    const p = await c.anonymousPage(); await p.goto('/login'); const submit = p.getByRole('button', { name: 'Đăng nhập', exact: true });
    await submit.click(); await expect(p.getByText('Vui lòng nhập email.', { exact: true })).toBeVisible(); await expect(p.getByText('Vui lòng nhập mật khẩu.', { exact: true })).toBeVisible(); await expect(p).toHaveURL(/\/login$/);
    await p.getByLabel('Email', { exact: true }).fill(credentials('organizer').email); await p.getByLabel('Mật khẩu', { exact: true }).fill('WrongOnly!2026');
    const response = p.waitForResponse(r => r.url().endsWith('/auth/login') && r.request().method() === 'POST'); await submit.click(); expect((await response).status()).toBe(401);
    await expect(p.getByText(/Sai|không đúng|không chính xác/i).first()).toBeVisible(); await expect(p).toHaveURL(/\/login$/); expect(await p.evaluate(() => localStorage.getItem('vigo_access_token'))).toBeNull();
  },
  'VIGO-UI-002': async (c) => {
    const t = await c.newTrip(); const { page } = await c.loginUI(); await page.goto(`/trips/${t.id}`); await expect(page.getByRole('banner').getByText(t.name, { exact: true })).toBeVisible(); await page.reload();
    const second = await page.context().newPage(); await second.goto(`/trips/${t.id}`);
    for (const p of [page, second]) { await expect(p.getByRole('banner').getByText(t.name, { exact: true })).toBeVisible(); expect(await p.evaluate(() => JSON.parse(localStorage.getItem('vigo_user_info') || '{}').id)).toBe(c.user('organizer')); }
  },
  'VIGO-UI-004': async (c) => {
    const t = await c.newTrip(); const { page } = await c.loginUI(); await page.goto(`/trips/${t.id}`); await expect(page.getByRole('banner').getByText(t.name, { exact: true })).toBeVisible();
    await page.goto('/home'); await page.getByRole('banner').getByRole('button').filter({ hasText: readSession('organizer').user.displayName }).click(); await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
    await page.goto('/login'); await c.loginUI('member', page); await expect(page.getByText(t.name, { exact: true })).toHaveCount(0); await page.goBack(); await page.reload();
    await expect(page.getByText(t.name, { exact: true })).toHaveCount(0); await page.goto(`/trips/${t.id}`); await expect(page.getByText(t.name, { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vigo_user_info') || '{}').id)).toBe(c.user('member'));
  },
  'VIGO-UI-005': async (c) => {
    const page = await c.page(); const dialog = await createForm(c, page); let calls = 0;
    await page.route('**/api/trips', async route => {
      if (route.request().method() !== 'POST') return route.continue(); calls++;
      const response = await route.fetch(); if (response.ok()) c.ownTrip(await response.json() as Trip);
      await new Promise(resolve => setTimeout(resolve, 900)); await route.fulfill({ response });
    });
    const button = dialog.getByRole('button', { name: 'Tạo Chuyến Đi Ngay', exact: true });
    await button.click({ clickCount: 3, delay: 25 }); await expect(button).toBeDisabled(); await expect(dialog).not.toBeVisible(); expect(calls).toBe(1);
    const list = await c.json<{ content: Trip[] }>('organizer', 'GET', '/trips?page=0&size=100'); expect(list.content.filter(t => t.name === c.tag)).toHaveLength(1);
  },
  'VIGO-UI-006': async (c) => {
    const t = await c.newTrip(); const page = await c.page();
    for (const fault of ['500', 'offline']) {
      const fail = async (route: import('@playwright/test').Route) => fault === '500' ? route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'E2E controlled server error' }) }) : route.abort('internetdisconnected');
      await page.route('**/api/trips?*', fail); await page.goto('/home'); await expect(page.getByText(/Không thể tải|Có lỗi|Thử lại/i).first()).toBeVisible(); await page.unroute('**/api/trips?*', fail); await page.reload(); await expect(page.getByRole('link', { name: t.name, exact: true })).toBeVisible();
      const dialog = await createForm(c, page); await page.route('**/api/trips', fail); await dialog.getByRole('button', { name: 'Tạo Chuyến Đi Ngay', exact: true }).click(); await expect(page.getByText('Không thể tạo chuyến đi', { exact: true })).toBeVisible(); await expect(dialog).toBeVisible(); await page.unroute('**/api/trips', fail);
      const retryCreate = page.waitForResponse(response => response.request().method() === 'POST' && response.url().endsWith('/api/trips')); await dialog.getByRole('button', { name: 'Tạo Chuyến Đi Ngay', exact: true }).click(); const created = await retryCreate; expect(created.status()).toBe(201); c.ownTrip(await created.json() as Trip); await expect(dialog).not.toBeVisible();
      await page.goto(`/trips/${t.id}`); await page.getByRole('banner').getByRole('button', { name: t.name, exact: true }).click(); const input = page.getByRole('banner').locator('input'); await input.fill(`${t.name}_edit`);
      await page.route(`**/api/trips/${t.id}`, route => route.request().method() === 'PATCH' ? fail(route) : route.continue()); await page.getByRole('banner').getByTitle('Lưu', { exact: true }).click(); await expect(page.getByText('Lỗi khi cập nhật chuyến đi', { exact: true })).toBeVisible();
      await page.unroute(`**/api/trips/${t.id}`); expect((await c.json<Trip>('organizer', 'GET', `/trips/${t.id}`)).name).toBe(t.name);
      const retryName = `${t.name}_${fault}_recovered`; await input.fill(retryName); const retryEdit = page.waitForResponse(response => response.request().method() === 'PATCH' && response.url().endsWith(`/trips/${t.id}`)); await page.getByRole('banner').getByTitle('Lưu', { exact: true }).click(); expect((await retryEdit).status()).toBe(200); t.name = retryName; await page.reload(); await expect(page.getByRole('banner').getByText(retryName, { exact: true })).toBeVisible();
      c.note(`Đã giả lập riêng ${fault} ở Chrome cho danh sách/tạo/sửa; backend giữ nguyên sau lỗi, thử lại tạo và sửa trên cùng form thành công sau khôi phục.`);
    }
  },
  'VIGO-UI-007': async (c) => {
    const t = await c.newTrip();
    for (const width of [360, 768, 1440]) {
      const page = await c.page('organizer', { width, height: 900 });
      for (const path of ['/login', '/home', `/trips/${t.id}`]) {
        if (path === '/login') { const anonymous = await c.anonymousPage(); await anonymous.setViewportSize({ width, height: 900 }); await anonymous.goto(path); await anonymous.getByLabel('Email', { exact: true }).fill('viewport@example.test'); await expect(anonymous.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeVisible(); expect(await anonymous.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), `Login ${width}px overflow`).toBe(true); }
        else { await page.goto(path); await expect(page.getByRole('banner')).toBeVisible(); if (path === '/home') { await page.getByRole('button', { name: /Tạo chuyến đi/i }).first().click(); await expect(page.getByRole('dialog')).toBeVisible(); await page.getByRole('dialog').getByRole('button', { name: 'Đóng cửa sổ', exact: true }).click(); } else { await page.getByTitle('Tùy chọn ngày', { exact: true }).first().click(); await page.getByRole('button', { name: 'Thêm hoạt động chi tiết', exact: true }).click(); await expect(page.getByRole('dialog')).toBeVisible(); }
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), `${path} ${width}px overflow`).toBe(true); }
      }
      c.note(`Đã mở đăng nhập/danh sách/chi tiết, nhập liệu và mở form ở viewport ${width}px.`);
    }
  },
};

async function fixture(c: BookContext, join = false) { const t = await c.newTrip({ join, viewer: true }); const item = await c.item(t); return { t, item }; }
export const itinerary: Record<string, Handler> = {
  'VIGO-ITIN-001': async c => {
    const t = await c.newTrip(); const { page, dialog, day } = await addForm(c, t); await dialog.getByLabel('Tên địa điểm / Hoạt động', { exact: true }).fill(`${c.tag}_Tham quan`); await dialog.locator('input[type=time]').nth(0).fill('09:00'); await dialog.locator('input[type=time]').nth(1).fill('10:00');
    const result = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith(`/days/${day.id}/items`)); await dialog.getByRole('button', { name: 'Lưu vào lịch trình', exact: true }).click(); expect((await result).status()).toBe(201); await page.reload(); const days = await c.days(t); expect(days[0].items).toHaveLength(1); expect(days[0].items[0]).toMatchObject({ title: `${c.tag}_Tham quan`, startTime: '09:00', endTime: '10:00' }); await expect(page.getByText(`${c.tag}_Tham quan`, { exact: true })).toBeVisible();
  },
  'VIGO-ITIN-002': async c => {
    const t = await c.newTrip(); const { dialog, day } = await addForm(c, t); await dialog.getByRole('button', { name: 'Lưu vào lịch trình', exact: true }).click(); await expect(dialog).toBeVisible();
    expect((await c.raw('organizer', 'POST', `/trips/${t.id}/itinerary/days/${day.id}/items`, { title: '', startTime: '09:00', endTime: '10:00' })).status()).toBe(400);
    const missingDay = await c.raw('organizer', 'POST', `/trips/${t.id}/itinerary/days/000000000000000000000099/items`, { title: 'Missing day', startTime: '09:00', endTime: '10:00' }); expect([400, 404]).toContain(missingDay.status()); expect((await c.days(t)).flatMap(d => d.items)).toHaveLength(0); c.note('Ngày được chọn từ lịch, không có trường ngày trống; đã thử dayId không tồn tại trực tiếp bên cạnh tên rỗng trên UI/API.');
  },
  'VIGO-ITIN-004': async c => {
    const t = await c.newTrip(); const { page, dialog, day } = await addForm(c, t); await dialog.getByLabel('Tên địa điểm / Hoạt động', { exact: true }).fill(c.tag); await dialog.locator('input[type=time]').nth(0).fill('10:00'); await dialog.locator('input[type=time]').nth(1).fill('09:00'); await dialog.getByRole('button', { name: 'Lưu vào lịch trình', exact: true }).click(); await expect(dialog).toBeVisible();
    const result = await c.raw('organizer', 'POST', `/trips/${t.id}/itinerary/days/${day.id}/items`, { title: c.tag, startTime: '10:00', endTime: '09:00' }); expect([400, 409, 422]).toContain(result.status()); expect((await c.days(t)).flatMap(d => d.items)).toHaveLength(0); await expect(page.getByText(/Không thể thêm|khung giờ|qua nửa đêm/i).first()).toBeVisible(); c.note('Khoảng 10:00–09:00 bị từ chối trên UI và API; không có hoạt động được lưu. Case không quy định cứng mã HTTP 400.');
  },
  'VIGO-ITIN-007': async c => {
    const { t, item } = await fixture(c); const page = await c.showTrip(t); await page.locator(`#timeline-item-${item.id}`).getByTitle('Nhấn để chỉnh sửa hoạt động', { exact: true }).click(); const dialog = page.getByRole('dialog'); await dialog.getByLabel('Tên hoạt động', { exact: true }).fill(`${c.tag}_edited`);
    for (const [i, hour] of [[0, '11'], [1, '12']] as const) { await dialog.getByTitle('Chọn giờ & phút', { exact: true }).nth(i).click(); await dialog.locator('button[data-selected]').filter({ hasText: new RegExp(`^${hour}$`) }).first().click(); await dialog.getByRole('heading').click(); }
    await dialog.getByRole('button', { name: /Lưu/ }).click(); await expect(dialog).not.toBeVisible(); await page.reload(); const updated = (await c.days(t))[0].items[0]; expect(updated).toMatchObject({ id: item.id, title: `${c.tag}_edited`, startTime: '11:00', endTime: '12:00' }); await expect(page.getByText(updated.title, { exact: true })).toBeVisible();
  },
  'VIGO-ITIN-008': async c => {
    const { t, item } = await fixture(c); const comment = await c.json<{ id: string }>('organizer', 'POST', `/trips/${t.id}/items/${item.id}/comments`, { content: `${c.tag}_linked` }, 201); const page = await c.showTrip(t); const card = page.locator(`#timeline-item-${item.id}`); await card.getByTitle('Tùy chọn hoạt động', { exact: true }).click(); await card.getByRole('button', { name: 'Xóa hoạt động', exact: true }).click(); const dialog = page.getByRole('dialog'); await dialog.getByRole('button', { name: 'Xác nhận', exact: true }).click(); await expect(dialog).not.toBeVisible(); await page.reload(); expect((await c.days(t)).flatMap(d => d.items)).toHaveLength(0); await expect(card).toHaveCount(0); expect([404, 410]).toContain((await c.raw('organizer', 'GET', `/trips/${t.id}/items/${item.id}/comments`)).status()); expect((await c.raw('organizer', 'PATCH', `/trips/${t.id}/comments/${comment.id}`, { content: 'orphan', expectedVersion: 1 })).ok()).toBe(false);
  },
  'VIGO-ITIN-009': async c => {
    const { t, item } = await fixture(c); const other = await c.json<Item>('organizer', 'POST', `/trips/${t.id}/itinerary/days/${(await c.days(t))[0].id}/items`, { title: `${c.tag}_H2`, startTime: '11:00', endTime: '12:00' }, 201); const page = await c.showTrip(t); const handle = page.locator(`#timeline-item-${other.id}`).getByRole('button', { name: 'Kéo sắp xếp hoạt động', exact: true }); await handle.focus(); await page.keyboard.press('Space'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Space');
    await expect.poll(async () => (await c.days(t))[0].items.map(i => i.id)).toEqual([other.id, item.id]); await page.reload(); const ids = (await c.days(t))[0].items.map(i => i.id); expect(ids).toEqual([other.id, item.id]); expect(new Set(ids).size).toBe(2);
  },
  'VIGO-ITIN-011': async c => {
    const { t, item } = await fixture(c); const page = await c.showTrip(t); const handle = page.locator(`#timeline-item-${item.id}`).getByRole('button', { name: 'Kéo sắp xếp hoạt động', exact: true }); await handle.scrollIntoViewIfNeeded(); const box = (await handle.boundingBox())!; await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(10, 10, { steps: 15 }); await page.mouse.up(); await page.reload(); expect((await c.days(t))[0].items.map(i => i.id)).toEqual([item.id]); await expect(page.locator(`#timeline-item-${item.id}`)).toHaveCount(1);
  },
  'VIGO-ITIN-012': async c => {
    const { t, item } = await fixture(c, true); const day = (await c.days(t))[0]; const before = await c.days(t); const page = await c.showTrip(t, 'viewer'); await expect(page.getByTitle('Tùy chọn ngày', { exact: true })).toHaveCount(0);
    for (const [method, path, data] of [['POST', `/days/${day.id}/items`, { title: 'Forbidden', startTime: '11:00', endTime: '12:00' }], ['PATCH', `/items/${item.id}`, { title: 'Forbidden', expectedVersion: item.version }], ['POST', `/items/${item.id}/deletion-preview`, undefined], ['PATCH', `/days/${day.id}/items/reorder`, { itemIds: [item.id] }]] as const) expect((await c.raw('viewer', method, `/trips/${t.id}/itinerary${path}`, data)).status()).toBe(403);
    expect(await c.days(t)).toEqual(before);
  },
  'VIGO-ITIN-013': async c => {
    const { t, item } = await fixture(c); const before = await c.days(t); expect((await c.raw('member', 'GET', `/trips/${t.id}/itinerary`)).status()).toBe(403); expect((await c.raw('member', 'PATCH', `/trips/${t.id}/itinerary/items/${item.id}`, { title: 'Forbidden', expectedVersion: item.version })).status()).toBe(403); expect(await c.days(t)).toEqual(before);
  },
};
