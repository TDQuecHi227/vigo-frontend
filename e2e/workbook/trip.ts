import { expect } from '@playwright/test';
import { type BookContext, type Handler, type Member, type Trip } from './context';

async function creationForm(c: BookContext) {
  const page = await c.page(); await page.goto('/home');
  await page.getByRole('button', { name: /Tạo chuyến đi/i }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Tạo Chuyến Đi Mới', exact: true })).toBeVisible();
  await dialog.getByLabel('Tên chuyến đi', { exact: true }).fill(c.tag);
  await dialog.getByPlaceholder('Nhập thành phố (VD: Vũng Tàu, Đà Nẵng, Nha Trang...)').fill('Đà Lạt');
  const start = new Date(); start.setUTCDate(start.getUTCDate() + 7);
  const end = new Date(start); end.setUTCDate(end.getUTCDate() + 2);
  await dialog.getByLabel('Ngày bắt đầu', { exact: true }).fill(start.toISOString().slice(0, 10));
  await dialog.getByLabel('Ngày kết thúc', { exact: true }).fill(end.toISOString().slice(0, 10));
  return { page, dialog };
}

export const tripHandlers: Record<string, Handler> = {
  'VIGO-TRIP-001': async (c) => {
    const { page, dialog } = await creationForm(c);
    const result = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/api/trips'));
    await dialog.getByRole('button', { name: 'Tạo Chuyến Đi Ngay', exact: true }).click();
    const response = await result; expect(response.status()).toBe(201); const trip = await response.json() as Trip; c.ownTrip(trip);
    await expect(dialog).not.toBeVisible();
    await page.getByRole('link', { name: trip.name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/trips/${trip.id}$`));
    const members = await c.json<Member[]>('organizer', 'GET', `/trips/${trip.id}/members`); expect(members).toHaveLength(1); expect(members[0].userId).toBe(c.user('organizer')); expect(members[0].role).toBe('ORGANIZER');
    expect((await c.raw('member', 'GET', `/trips/${trip.id}`)).status()).toBe(403);
    const list = await c.json<{ content: Trip[] }>('organizer', 'GET', '/trips?page=0&size=100'); expect(list.content.filter((t) => t.name === c.tag)).toHaveLength(1);
    c.note('Tạo bằng form Chrome: một chuyến duy nhất, đúng tên, A là ORGANIZER, B ngoài nhóm bị 403.');
  },
  'VIGO-TRIP-002': async (c) => {
    const { dialog } = await creationForm(c);
    for (const field of ['Tên chuyến đi', 'Ngày bắt đầu', 'Ngày kết thúc']) {
      const input = dialog.getByLabel(field, { exact: true }); const value = await input.inputValue(); await input.fill('');
      await dialog.getByRole('button', { name: 'Tạo Chuyến Đi Ngay', exact: true }).click(); await expect(dialog).toBeVisible(); await input.fill(value);
    }
    const destination = dialog.getByPlaceholder('Nhập thành phố (VD: Vũng Tàu, Đà Nẵng, Nha Trang...)'); await destination.fill('');
    await dialog.getByRole('button', { name: 'Tạo Chuyến Đi Ngay', exact: true }).click(); await expect(dialog.getByText('Vui lòng chọn hoặc nhập điểm đến')).toBeVisible();
    const list = await c.json<{ content: Trip[] }>('organizer', 'GET', '/trips?page=0&size=100'); expect(list.content.some((t) => t.name === c.tag)).toBe(false); c.note('Thử bỏ từng trường bắt buộc trên form; không tạo chuyến dở dang.');
  },
  'VIGO-TRIP-003': async (c) => {
    const { dialog } = await creationForm(c); await dialog.getByLabel('Ngày bắt đầu', { exact: true }).fill('2026-12-20'); await dialog.getByLabel('Ngày kết thúc', { exact: true }).fill('2026-12-19');
    await dialog.getByRole('button', { name: 'Tạo Chuyến Đi Ngay', exact: true }).click(); await expect(dialog.getByText('Ngày kết thúc phải sau hoặc cùng ngày bắt đầu')).toBeVisible();
    const list = await c.json<{ content: Trip[] }>('organizer', 'GET', '/trips?page=0&size=100'); expect(list.content.some((t) => t.name === c.tag)).toBe(false);
  },
  'VIGO-TRIP-005': async (c) => {
    const own = await c.newTrip(); const other = await c.newTrip({ owner: 'member' });
    const page = await c.page(); await page.goto('/home'); await expect(page.getByRole('link', { name: own.name, exact: true })).toBeVisible();
    await page.reload(); await expect(page.getByRole('link', { name: own.name, exact: true })).toBeVisible(); await expect(page.getByRole('link', { name: other.name, exact: true })).toHaveCount(0);
    const list = await c.json<{ content: Trip[] }>('organizer', 'GET', '/trips?page=0&size=100'); expect(list.content.some((t) => t.id === other.id)).toBe(false);
  },
  'VIGO-TRIP-006': async (c) => {
    const trip = await c.newTrip({ join: true, viewer: true }); const before = await c.json<Member[]>('organizer', 'GET', `/trips/${trip.id}/members`); const page = await c.showTrip(trip);
    await page.getByRole('banner').getByRole('button', { name: trip.name, exact: true }).click(); const edit = page.getByRole('banner').locator('input');
    const nextName = `${trip.name}_edited`; await edit.fill(nextName);
    const renamed = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.url().endsWith(`/trips/${trip.id}`));
    await edit.press('Enter'); expect((await renamed).status()).toBe(200); await expect(page.getByRole('banner').getByText(nextName, { exact: true })).toBeVisible();
    const current = await c.json<Trip>('organizer', 'GET', `/trips/${trip.id}`);
    const start = new Date(current.startDate); start.setUTCDate(start.getUTCDate() + 1); const end = new Date(current.endDate); end.setUTCDate(end.getUTCDate() + 1);
    // Use the API preview/confirmation contract for the date change, then verify UI after reload.
    const preview = await c.json<{ previewToken: string }>('organizer', 'POST', `/trips/${trip.id}/date-range/preview`, { startDate: start.toISOString(), endDate: end.toISOString() });
    await c.json('organizer', 'PATCH', `/trips/${trip.id}/date-range`, { previewToken: preview.previewToken });
    await page.reload(); await expect(page.getByRole('banner').getByText(nextName, { exact: true })).toBeVisible();
    const after = await c.json<Trip>('organizer', 'GET', `/trips/${trip.id}`); expect(after.name).toBe(nextName); expect(after.startDate.slice(0, 10)).toBe(start.toISOString().slice(0, 10));
    expect((await c.json<Member[]>('organizer', 'GET', `/trips/${trip.id}/members`)).map((m) => [m.userId, m.role])).toEqual(before.map((m) => [m.userId, m.role])); c.note('Đổi tên qua UI; đổi ngày qua preview/apply API; reload đối chiếu dữ liệu và membership nguyên vẹn.');
  },
  'VIGO-TRIP-007': async (c) => {
    const trip = await c.newTrip(); await c.item(trip); const page = await c.page(); await page.goto('/home');
    const card = page.locator('div.group.relative').filter({ has: page.getByRole('link', { name: trip.name, exact: true }) }).first();
    page.once('dialog', (dialog) => dialog.accept()); const result = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().endsWith(`/trips/${trip.id}`));
    await card.getByRole('button', { name: 'Xóa chuyến đi', exact: true }).click(); expect((await result).status()).toBe(200);
    await page.reload(); await expect(page.getByRole('link', { name: trip.name, exact: true })).toHaveCount(0);
    expect([403, 404]).toContain((await c.raw('organizer', 'GET', `/trips/${trip.id}`)).status()); expect([403, 404]).toContain((await c.raw('organizer', 'GET', `/trips/${trip.id}/itinerary`)).status());
  },
  'VIGO-TRIP-008': async (c) => { const r = await c.raw('organizer', 'DELETE', '/trips/000000000000000000000099'); expect(r.status()).toBe(404); },
  'VIGO-TRIP-009': async (c) => { await readTrip(c, 'member'); },
  'VIGO-TRIP-010': async (c) => { await readTrip(c, 'viewer'); },
  'VIGO-TRIP-011': async (c) => {
    const t = await c.newTrip({ join: true, viewer: true }); const before = await c.json<Trip>('organizer', 'GET', `/trips/${t.id}`);
    expect((await c.raw('viewer', 'PATCH', `/trips/${t.id}`, { name: `${c.tag}_bad`, expectedCollaborationVersion: before.collaborationVersion })).status()).toBe(403);
    expect((await c.raw('viewer', 'DELETE', `/trips/${t.id}`)).status()).toBe(403); expect((await c.json<Trip>('organizer', 'GET', `/trips/${t.id}`)).name).toBe(before.name);
  },
  'VIGO-TRIP-013': async (c) => {
    const t = await c.newTrip(); expect((await c.raw('member', 'GET', `/trips/${t.id}`)).status()).toBe(403);
    expect((await c.raw('member', 'PATCH', `/trips/${t.id}`, { name: `${c.tag}_bad`, expectedCollaborationVersion: t.collaborationVersion })).status()).toBe(403);
    expect((await c.raw('member', 'DELETE', `/trips/${t.id}`)).status()).toBe(403); expect((await c.json<Trip>('organizer', 'GET', `/trips/${t.id}`)).name).toBe(t.name);
  },
  'VIGO-TRIP-014': async (c) => { const t = await c.newTrip(); const other = await c.newTrip({ owner: 'member' }); expect((await c.raw('organizer', 'GET', `/trips/${other.id}`)).status()).toBe(403); expect((await c.json<Trip>('organizer', 'GET', `/trips/${t.id}`)).id).toBe(t.id); },
};

async function readTrip(c: BookContext, role: 'member' | 'viewer') {
  const t = await c.newTrip({ join: true, viewer: true }); const item = await c.item(t); const page = await c.page(role);
  await page.goto('/home'); await page.getByRole('link', { name: t.name, exact: true }).click(); await expect(page.getByText(item.title, { exact: true })).toBeVisible(); await page.reload(); await expect(page.getByText(item.title, { exact: true })).toBeVisible();
  if (role === 'viewer') await expect(page.getByText('Chỉ xem', { exact: true }).first()).toBeVisible();
  c.note(`Vai trò ${role}: mở từ danh sách, xem hoạt động và reload đúng dữ liệu được cấp quyền.`);
}

export const memberBlocks: Record<string, string> = {
  'VIGO-MEM-001': 'Chưa có hộp thư test của người nhận để nhận và chấp nhận lời mời email thật.',
  'VIGO-MEM-008': 'Cần ít nhất 15 tài khoản dùng riêng có thể dọn để kiểm tra biên 15; hiện chỉ có ba tài khoản được cung cấp.',
  'VIGO-MEM-009': 'Cần 16 tài khoản test riêng; không tự tạo hàng loạt user hoặc giả mạo membership.',
  'VIGO-MEM-010': 'Cần nhóm 14 người và hai outsider riêng để tranh vị trí cuối; dữ liệu này chưa có.',
};
export const members: Record<string, Handler> = {
  'VIGO-MEM-002': async (c) => { const t = await c.newTrip(); const token = await c.invitation(t); const page = await c.page('member'); await page.goto(`/join-trip?token=${encodeURIComponent(token)}`); await page.getByRole('button', { name: /Tham gia/i }).click(); await expect(page).toHaveURL(new RegExp(`/trips/${t.id}$`)); expect((await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`)).filter((m) => m.userId === c.user('member'))).toHaveLength(1); },
  'VIGO-MEM-003': async (c) => { const t = await c.newTrip(); expect((await c.raw('organizer', 'POST', `/trips/${t.id}/invitations`, { type: 'EMAIL', role: 'MEMBER', email: 'abc@' })).status()).toBe(400); expect(await c.json<unknown[]>('organizer', 'GET', `/trips/${t.id}/invitations`)).toHaveLength(0); },
  'VIGO-MEM-004': async (c) => { const t = await c.newTrip(); await c.join(t, 'member'); const r = await c.raw('organizer', 'POST', `/trips/${t.id}/invitations`, { type: 'EMAIL', role: 'MEMBER', email: (await import('../support/env')).credentials('member').email }); expect([400, 409]).toContain(r.status()); expect((await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`)).filter((m) => m.userId === c.user('member'))).toHaveLength(1); },
  'VIGO-MEM-005': async (c) => { const t = await c.newTrip(); const token = await c.invitation(t); const changed = (token[0] === 'A' ? 'B' : 'A') + token.slice(1); for (const invalid of [changed, 'e2e-invalid-token']) { const r = await c.raw('member', 'POST', '/trip-invitations/accept', { token: invalid }); expect([400, 404]).toContain(r.status()); expect((await r.text()).includes(t.name)).toBe(false); } expect(await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`)).toHaveLength(1); },
  'VIGO-MEM-007': async (c) => { const t = await c.newTrip(); const token = await c.invitation(t); await c.json('member', 'POST', '/trip-invitations/accept', { token }); const r = await c.raw('member', 'POST', '/trip-invitations/accept', { token }); expect([200, 400, 409]).toContain(r.status()); expect((await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`)).filter((m) => m.userId === c.user('member'))).toHaveLength(1); },
  'VIGO-MEM-011': async (c) => { await leave(c, 'member'); },
  'VIGO-MEM-012': async (c) => { await leave(c, 'viewer'); },
  'VIGO-MEM-016': async (c) => { const t = await c.newTrip(); await c.join(t, 'member'); expect((await c.raw('member', 'DELETE', `/trips/${t.id}/members/me`)).status()).toBe(200); await c.join(t, 'member', 'VIEWER'); const list = await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`); expect(list.filter((m) => m.userId === c.user('member'))).toHaveLength(1); expect(list.find((m) => m.userId === c.user('member'))?.role).toBe('VIEWER'); },
};
async function leave(c: BookContext, role: 'member' | 'viewer') {
  const t = await c.newTrip({ join: true, viewer: true }); const before = await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`);
  expect((await c.raw(role, 'DELETE', `/trips/${t.id}/members/me`)).status()).toBe(200); expect((await c.raw(role, 'GET', `/trips/${t.id}`)).status()).toBe(403);
  const after = await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`); expect(after.some((m) => m.userId === c.user(role))).toBe(false); expect(after.map((m) => m.userId).sort()).toEqual(before.filter((m) => m.userId !== c.user(role)).map((m) => m.userId).sort());
}
