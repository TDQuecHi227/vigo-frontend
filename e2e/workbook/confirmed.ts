import { expect } from '@playwright/test';
import { apiURL } from '../support/session';
import { credentials } from '../support/env';
import { type BookContext, type Handler, type Item, type Member, type Expense, type Settlement } from './context';
import { addForm, commentPanel } from './planner';
import { pollFixture, getPoll, ballot, type Comment } from './votes';
import { anotherPlace } from './places';
import { setup } from './templates';
import { fixtureDatabase } from './database';
import { isolatedUsers } from './isolated-users';

const rejected = (status: number) => expect([400, 403, 404, 409, 410, 422]).toContain(status);
async function commentFixture(c: BookContext) {
  const t = await c.newTrip({ join: true, viewer: true }); const item = await c.item(t);
  return { t, item, path: `/trips/${t.id}/items/${item.id}/comments` };
}
const expensePayload = (c: BookContext, amount: number) => ({ description: c.tag, amount, payerId: c.user('organizer'), participantIds: ['organizer', 'member', 'viewer'].map(r => c.user(r as 'organizer')), splitMethod: 'EQUAL', category: 'FOOD' });
const templatePayload = (c: BookContext, suffix: string, budget = 1, destination = 'Đà Lạt', days = 2) => ({ name: `${c.tag}_${suffix}`, description: 'E2E', destination, durationDays: days, estimatedBudget: budget, tags: ['e2e-test'], days: Array.from({ length: days }, (_, i) => ({ dayNumber: i + 1, activities: [{ title: `${c.tag}_H${i}`, order: 1, startTime: '09:00', endTime: '10:00', note: 'E2E' }] })) });

export const confirmedBlocks: Record<string, string> = {
  'VIGO-MAP-027': 'Đã chốt cách xử lý địa điểm Geoapify cũ. Chưa có bản sao DB và công cụ migration cô lập để chạy, không thử migration trên dữ liệu đang dùng.',
};
export const confirmed: Record<string, Handler> = {
  'VIGO-AUTH-006': async c => {
    const account = credentials('organizer');
    for (const email of [account.email.toUpperCase(), `  ${account.email}  `]) {
      const page = await c.anonymousPage(); await page.goto('/login');
      await c.loginUI('organizer', page, email);
      const current = await page.evaluate(() => JSON.parse(localStorage.getItem('vigo_user_info') || '{}').id);
      expect(current).toBe(c.user('organizer'));
    }
    c.note('Hai biến thể hoa thường/khoảng trắng đăng nhập bằng form Chrome cùng userId.');
  },
  'VIGO-AUTH-007': async c => {
    const page = await c.anonymousPage(); await page.goto('/register');
    await expect(page.getByRole('button', { name: /Đăng ký|Tạo tài khoản/ }).first()).toBeVisible();
    c.block('Đã chốt bắt buộc xác minh email. Chưa có hộp thư dùng một lần có quyền đọc link xác minh; không tạo email giả rồi ghi Pass cho toàn luồng đăng ký.');
  },
  'VIGO-AUTH-008': async c => {
    const r = await c.request.post(apiURL('/auth/register'), { data: { displayName: c.tag, email: credentials('organizer').email, password: 'E2eDuplicate!123' } });
    expect([400, 409]).toContain(r.status()); const text = await r.text(); expect(text).not.toMatch(/passwordHash|accessToken|refreshToken/);
    const { session } = await c.loginUI(); expect(session.user.id).toBe(c.user('organizer'));
    c.note(`Email trùng HTTP ${r.status()}, mật khẩu cũ vẫn đăng nhập cùng user; không có đăng ký mới thành công.`);
  },
  'VIGO-AUTH-009': async c => {
    const page = await c.anonymousPage(); await page.goto('/register');
    for (const password of ['a'.repeat(7), 'a'.repeat(73), 'á'.repeat(37)]) {
      const r = await c.request.post(apiURL('/auth/register'), { data: { displayName: c.tag, email: `${c.tag.toLowerCase()}@vigo.example.test`, password } });
      expect(r.status()).toBe(400); c.note(`Mật khẩu ${password.length} ký tự/${Buffer.byteLength(password)} byte bị từ chối HTTP 400.`);
    }
    c.block('Đã chạy các biên ngoài giới hạn 7/73 ASCII và Unicode 74 byte. Biên hợp lệ 8/72 phải đăng ký bằng hộp thư test thật để xác minh/dọn user; chưa có hộp thư nên chưa đánh Pass toàn case.');
  },
  'VIGO-AUTH-012': async c => {
    const [user] = await isolatedUsers(c); const page = await c.anonymousPage(); await page.goto('/login');
    for (const newPassword of ['', '1234567', 'a'.repeat(73), 'á'.repeat(37)]) {
      const r = await c.request.post(apiURL('/auth/change-password'), { headers: { Authorization: `Bearer ${user.session.accessToken}` }, data: { currentPassword: user.password, newPassword } }); expect(r.status()).toBe(400);
    }
    const login = await c.request.post(apiURL('/auth/login'), { data: { email: user.email, password: user.password } }); expect(login.status()).toBe(200);
    c.note('Bốn mật khẩu mới không hợp lệ bị từ chối; mật khẩu fixture cũ vẫn đăng nhập được.');
  },
  'VIGO-TRIP-004': async c => {
    const t = await c.newTrip({ days: 1 }); const days = await c.days(t); expect(days).toHaveLength(1);
    expect(t.startDate.slice(0, 10)).toBe(t.endDate.slice(0, 10));
    const page = await c.showTrip(t); await expect(page.locator('[data-day-id]')).toHaveCount(1); await page.reload(); await expect(page.locator('[data-day-id]')).toHaveCount(1);
  },
  'VIGO-TRIP-012': async c => {
    const t = await c.newTrip({ join: true }); const before = await c.json('organizer', 'GET', `/trips/${t.id}`);
    expect((await c.raw('member', 'PATCH', `/trips/${t.id}`, { name: `${c.tag}_forbidden`, expectedCollaborationVersion: t.collaborationVersion })).status()).toBe(403);
    expect(await c.json('organizer', 'GET', `/trips/${t.id}`)).toEqual(before); await c.showTrip(t, 'member');
  },
  'VIGO-MEM-006': async c => {
    const t = await c.newTrip(); const token = await c.invitation(t); await fixtureDatabase('expire-invites', t.id);
    const page = await c.page('member'); await page.goto(`/join-trip?token=${encodeURIComponent(token)}`);
    rejected((await c.raw('member', 'POST', '/trip-invitations/accept', { token })).status());
    expect(await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`)).toHaveLength(1);
    c.note('Chỉ expiresAt của lời mời trong chuyến E2E được đặt về quá khứ, token là link thật backend cấp.');
  },
  'VIGO-MEM-013': async c => {
    const t = await c.newTrip({ join: true }); rejected((await c.raw('organizer', 'DELETE', `/trips/${t.id}/members/me`)).status());
    expect((await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`)).filter(m => m.role === 'ORGANIZER')).toHaveLength(1); await c.showTrip(t);
  },
  'VIGO-MEM-014': async c => {
    const t = await c.newTrip({ join: true }); await c.showTrip(t); c.note('Kiểm tra khả năng cấp Organizer thứ hai trước khi cho người tổ chức ban đầu rời; API hiện có thể chỉ cho một Organizer, đây là khoảng thiếu so với quy tắc vừa chốt.');
    await c.json('organizer', 'PATCH', `/trips/${t.id}/members/${c.user('member')}/role`, { role: 'ORGANIZER' });
    expect((await c.raw('organizer', 'DELETE', `/trips/${t.id}/members/me`)).status()).toBe(200); c.owners.set(t.id, 'member');
    expect((await c.raw('organizer', 'GET', `/trips/${t.id}`)).status()).toBe(403);
    const list = await c.json<Member[]>('member', 'GET', `/trips/${t.id}/members`); expect(list.find(m => m.userId === c.user('member'))?.role).toBe('ORGANIZER');
    const page = await c.page('member'); await page.goto(`/trips/${t.id}`); await expect(page.getByRole('banner').getByText(t.name, { exact: true })).toBeVisible();
  },
  'VIGO-MEM-015': async c => {
    const t = await c.newTrip({ join: true, viewer: true }); const before = await c.json('organizer', 'GET', `/trips/${t.id}/invitations`);
    expect((await c.raw('viewer', 'POST', `/trips/${t.id}/invitations`, { type: 'LINK', role: 'MEMBER' })).status()).toBe(403);
    expect(await c.json('organizer', 'GET', `/trips/${t.id}/invitations`)).toEqual(before); await c.showTrip(t, 'viewer');
  },
  'VIGO-ITIN-003': async c => {
    const t = await c.newTrip(); const other = await c.newTrip();
    const start = new Date(t.startDate); start.setUTCDate(start.getUTCDate() - 1); const end = new Date(t.endDate); end.setUTCDate(end.getUTCDate() + 1);
    await c.json('organizer', 'PATCH', `/trips/${other.id}`, { startDate: start.toISOString(), endDate: end.toISOString(), expectedCollaborationVersion: other.collaborationVersion });
    const foreign = await c.days(other);
    for (const day of [foreign[0], foreign.at(-1)!]) rejected((await c.raw('organizer', 'POST', `/trips/${t.id}/itinerary/days/${day.id}/items`, { title: c.tag, startTime: '09:00', endTime: '10:00' })).status());
    expect((await c.days(t)).flatMap(d => d.items)).toHaveLength(0); await c.showTrip(t);
  },
  'VIGO-ITIN-004': async c => {
    const t = await c.newTrip(); const { dialog, day } = await addForm(c, t, 2);
    await dialog.getByLabel('Tên địa điểm / Hoạt động', { exact: true }).fill(c.tag); await dialog.locator('input[type=time]').nth(0).fill('10:00'); await dialog.locator('input[type=time]').nth(1).fill('09:00');
    await dialog.getByRole('button', { name: 'Lưu vào lịch trình', exact: true }).click(); await expect(dialog).toBeVisible();
    rejected((await c.raw('organizer', 'POST', `/trips/${t.id}/itinerary/days/${day.id}/items`, { title: c.tag, startTime: '10:00', endTime: '09:00' })).status());
    expect((await c.days(t)).flatMap(d => d.items)).toHaveLength(0); c.note('Tiêu chí hiệu lực đã chốt: 10–09 là qua đêm; chạy trên ngày cuối để thực sự vượt khoảng chuyến. Không phủ nhận quan sát endDayOffset=1 của lần trước.');
  },
  'VIGO-ITIN-005': async c => {
    const t = await c.newTrip(); await c.item(t); const day = (await c.days(t))[0]; const path = `/trips/${t.id}/itinerary/days/${day.id}/items`;
    const body = { title: c.tag, startTime: '09:30', endTime: '10:30' }; rejected((await c.raw('organizer', 'POST', path, body)).status());
    await c.json('organizer', 'POST', path, { ...body, flexible: true }, 201); expect((await c.days(t))[0].items).toHaveLength(2); await c.showTrip(t);
  },
  'VIGO-ITIN-006': async c => {
    const t = await c.newTrip(); const days = await c.days(t);
    const body = { title: c.tag, startTime: '23:30', endTime: '00:30' };
    const item = await c.json<Item & { endDayOffset: number }>('organizer', 'POST', `/trips/${t.id}/itinerary/days/${days[0].id}/items`, body, 201); expect(item.endDayOffset).toBe(1);
    rejected((await c.raw('organizer', 'POST', `/trips/${t.id}/itinerary/days/${days[2].id}/items`, body)).status());
    const page = await c.showTrip(t); await page.reload(); expect((await c.days(t)).flatMap(d => d.items)).toHaveLength(1); await expect(page.locator(`#timeline-item-${item.id}`)).toBeVisible();
  },
  'VIGO-ITIN-010': async c => {
    const t = await c.newTrip(); const item = await c.item(t); const days = await c.days(t); const page = await c.showTrip(t);
    const handle = page.locator(`#timeline-item-${item.id}`).getByRole('button', { name: 'Kéo sắp xếp hoạt động', exact: true });
    const target = page.locator(`[data-day-id="${days[1].id}"] > .pt-1`); await target.scrollIntoViewIfNeeded(); await handle.scrollIntoViewIfNeeded();
    const cardBox = (await page.locator(`#timeline-item-${item.id}`).boundingBox())!; const handleBox = (await handle.boundingBox())!; const dropBox = (await target.boundingBox())!;
    const x = handleBox.x + handleBox.width / 2; const y = handleBox.y + handleBox.height / 2;
    const goalX = dropBox.x + dropBox.width / 2 - (cardBox.x + cardBox.width / 2 - x); const goalY = dropBox.y + dropBox.height / 2 - (cardBox.y + cardBox.height / 2 - y);
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 10, y, { steps: 4 }); await page.mouse.move(goalX, goalY, { steps: 30 });
    await expect(target, 'DndKit nhận đúng vùng thả ngày thứ hai trước khi nhả chuột').toHaveClass(/ring-2/); await page.mouse.up();
    await expect.poll(async () => (await c.days(t))[1].items.some(i => i.id === item.id)).toBe(true);
    const after = await c.days(t); expect(after.flatMap(d => d.items).filter(i => i.id === item.id)).toHaveLength(1); expect(after[0].items).toHaveLength(0);
    expect(after[1].items[0].version).toBeGreaterThan(item.version); await page.reload(); await expect(page.locator(`[data-day-id="${days[1].id}"] #timeline-item-${item.id}`)).toBeVisible();
  },
  'VIGO-VOTE-004': async c => {
    const f = await commentFixture(c);
    for (const length of [1999, 2000]) expect((await c.raw('member', 'POST', f.path, { content: 'x'.repeat(length) })).status()).toBe(201);
    expect((await c.raw('member', 'POST', f.path, { content: 'x'.repeat(2001) })).status()).toBe(400);
    expect((await c.json<{ content: Comment[] }>('member', 'GET', f.path)).content.map(x => x.content.length).sort()).toEqual([1999, 2000]); await c.showTrip(f.t, 'member');
  },
  'VIGO-VOTE-005': async c => {
    const f = await commentFixture(c); const comment = await c.json<Comment>('member', 'POST', f.path, { content: `${c.tag}_old` }, 201);
    const edited = await c.json<Comment>('member', 'PATCH', `/trips/${f.t.id}/comments/${comment.id}`, { content: `${c.tag}_edited`, expectedVersion: comment.version });
    const page = await c.showTrip(f.t, 'member'); await expect((await commentPanel(page, f.item)).getByText(edited.content, { exact: true })).toBeVisible();
    expect((await c.raw('member', 'DELETE', `/trips/${f.t.id}/comments/${comment.id}?expectedVersion=${edited.version}`)).status()).toBe(204);
    await page.reload(); await commentPanel(page, f.item); await expect(page.getByText(edited.content, { exact: true })).toHaveCount(0); expect((await c.json<{ content: Comment[] }>('member', 'GET', f.path)).content).toHaveLength(0);
  },
  'VIGO-VOTE-006': async c => {
    const f = await commentFixture(c); const comment = await c.json<Comment>('organizer', 'POST', f.path, { content: c.tag }, 201);
    expect((await c.raw('member', 'PATCH', `/trips/${f.t.id}/comments/${comment.id}`, { content: 'forbidden', expectedVersion: comment.version })).status()).toBe(403);
    expect((await c.raw('member', 'DELETE', `/trips/${f.t.id}/comments/${comment.id}?expectedVersion=${comment.version}`)).status()).toBe(403);
    expect((await c.json<{ content: Comment[] }>('organizer', 'GET', f.path)).content[0]).toMatchObject({ content: c.tag, version: comment.version }); await c.showTrip(f.t, 'member');
  },
  'VIGO-VOTE-009': async c => {
    const f = await pollFixture(c); const response = await c.raw('member', 'POST', `/trips/${f.t.id}/items/${f.item.id}/vote-options`, { placeId: f.place.id, expectedVersion: f.vote.version });
    expect([200, 201, 400, 409]).toContain(response.status()); expect((await getPoll(c, f.t, f.vote)).options.filter(o => o.placeId === f.place.id)).toHaveLength(1); await c.showTrip(f.t, 'member');
  },
  'VIGO-VOTE-014': async c => {
    const f = await pollFixture(c); const q = await anotherPlace(c);
    const add = await c.raw('member', 'POST', `/trips/${f.t.id}/items/${f.item.id}/vote-options`, { placeId: q.id, expectedVersion: f.vote.version }); expect([200, 201]).toContain(add.status());
    let p = await getPoll(c, f.t, f.vote, 'member'); expect((await ballot(c, f.t, p)).status()).toBe(200); p = await getPoll(c, f.t, p, 'member');
    const optionQ = p.options.find(o => o.placeId === q.id)!; expect(optionQ).toBeTruthy(); expect((await c.raw('member', 'PUT', `/trips/${f.t.id}/votes/${p.id}/ballot`, { optionId: optionQ.id, expectedVersion: p.version })).status()).toBe(200);
    p = await getPoll(c, f.t, p, 'member'); expect(p.totalBallots).toBe(1); expect(p.myOptionId).toBe(optionQ.id); expect(p.options.map(o => o.voteCount).sort()).toEqual([0, 1]);
    expect([200, 204]).toContain((await c.raw('member', 'DELETE', `/trips/${f.t.id}/votes/${p.id}/ballot?expectedVersion=${p.version}`)).status());
    p = await getPoll(c, f.t, p, 'member'); expect(p.totalBallots).toBe(0); expect(p.options.every(o => o.voteCount === 0)).toBe(true); await c.showTrip(f.t, 'member');
  },
  'VIGO-VOTE-017': async c => {
    const f = await pollFixture(c); const before = await getPoll(c, f.t, f.vote);
    expect((await c.raw('viewer', 'POST', `/trips/${f.t.id}/items/${f.item.id}/comments`, { content: 'forbidden' })).status()).toBe(403);
    expect((await c.raw('viewer', 'POST', `/trips/${f.t.id}/items/${f.item.id}/vote-options`, { placeId: f.place.id, expectedVersion: f.vote.version })).status()).toBe(403);
    expect((await ballot(c, f.t, f.vote, 'viewer')).status()).toBe(403); expect(await getPoll(c, f.t, f.vote)).toEqual(before);
    const page = await c.showTrip(f.t, 'viewer'); await page.getByRole('button', { name: /^(?:Mở )?Thảo luận/i }).click(); await expect(page.getByPlaceholder('Viết bình luận cho hoạt động này...')).toHaveCount(0);
  },
  'VIGO-TPL-003': async c => {
    const { call, create } = await setup(c); for (const amount of [0, 1]) expect((await create(templatePayload(c, `ok${amount}`, amount))).estimatedBudget).toBe(amount);
    for (const amount of [-1, 1.5]) { const body = templatePayload(c, `invalid${amount}`, amount); const r = await call('POST', '', body); if (r.status() === 201) { const saved = await r.json(); c.cleanupTasks.push(async () => { expect((await call('DELETE', `/${saved.id}`)).status()).toBe(204); }); } expect.soft(r.status(), `estimatedBudget=${amount} must be rejected`).toBe(400); }
    await (await c.page()).goto('/templates');
  },
  'VIGO-TPL-014': async c => {
    const { create } = await setup(c); const destination = `${c.tag}_DaLat`;
    const match = await create(templatePayload(c, 'match', 1, destination), true); const draft = await create(templatePayload(c, 'draft', 1, destination)); const other = await create(templatePayload(c, 'other', 1, `${c.tag}_Hue`), true); const three = await create(templatePayload(c, '3days', 1, destination, 3), true);
    const list = await c.json<Array<{ id: string; status: string; durationDays: number; destination: string }>>('organizer', 'GET', `/itinerary-templates/recommended?destination=${encodeURIComponent(destination)}&days=2&size=50`);
    expect(list.some(t => t.id === match.id)).toBe(true); expect(list.some(t => [draft.id, other.id, three.id].includes(t.id))).toBe(false); expect(list.every(t => t.status === 'PUBLISHED' && t.durationDays === 2 && t.destination === destination)).toBe(true); await (await c.page()).goto('/templates');
  },
  'VIGO-EXP-003': async c => { const t = await c.newTrip({ join: true }); const e = await c.expense(t, 1); expect(e.shares.map(s => s.amount).sort()).toEqual([0, 0, 1]); expect(e.shares.reduce((a, s) => a + s.amount, 0)).toBe(1); await c.showTrip(t); },
  'VIGO-EXP-006': async c => {
    const t = await c.newTrip({ join: true }); const response = await c.raw('organizer', 'POST', `/trips/${t.id}/expenses`, { ...expensePayload(c, 100_000), splitMethod: 'RATIO', ratios: [{ memberId: c.user('organizer'), percentage: 50 }, { memberId: c.user('member'), percentage: 30 }, { memberId: c.user('viewer'), percentage: 20 }] });
    await c.showTrip(t); c.note('Positive control 50/30/20 phải tạo được trước khi thử tổng 90/120; unsupported RATIO không được coi là validation tỷ lệ đạt.'); expect(response.status(), 'RATIO positive control must work').toBe(201);
    for (const ratio of [[50, 30, 10], [60, 60, 0]]) expect((await c.raw('organizer', 'POST', `/trips/${t.id}/expenses`, { ...expensePayload(c, 100_000), splitMethod: 'RATIO', ratios: ratio.map((percentage, i) => ({ memberId: expensePayload(c, 1).participantIds[i], percentage })) })).status()).toBe(400);
  },
  'VIGO-EXP-008': async c => { const t = await c.newTrip({ join: true }); for (const amount of [-100, 0]) expect((await c.raw('organizer', 'POST', `/trips/${t.id}/expenses`, expensePayload(c, amount))).status()).toBe(400); expect(await c.json<Expense[]>('organizer', 'GET', `/trips/${t.id}/expenses`)).toHaveLength(0); await c.showTrip(t); },
  'VIGO-EXP-010': async c => {
    const t = await c.newTrip({ join: true }); for (const amount of [999_999_999_999, 1_000_000_000_000]) { const e = await c.expense(t, amount); expect(e.amount).toBe(amount); expect(e.shares.every(s => Number.isSafeInteger(s.amount))).toBe(true); expect(e.shares.reduce((a, s) => a + s.amount, 0)).toBe(amount); }
    const r = await c.raw('organizer', 'POST', `/trips/${t.id}/expenses`, expensePayload(c, 1_000_000_000_001)); await c.showTrip(t); expect(r.status(), 'Business amount cap 1e12 VND').toBe(400);
  },
  'VIGO-EXP-025': async c => {
    const t = await c.newTrip({ join: true }); await c.expense(t); const before = await c.balances(t);
    const r = await c.raw('member', 'DELETE', `/trips/${t.id}/members/me`); await c.showTrip(t); rejected(r.status()); expect(await c.balances(t)).toEqual(before); expect((await c.json<Member[]>('organizer', 'GET', `/trips/${t.id}/members`)).some(m => m.userId === c.user('member'))).toBe(true);
  },
  'VIGO-SETTLE-004': async c => {
    const t = await c.newTrip({ join: true }); await c.expense(t, 200_000, 'organizer', ['organizer', 'member']); const before = await c.balances(t);
    const r = await c.raw('member', 'POST', `/trips/${t.id}/settlements`, { fromMemberId: c.user('member'), toMemberId: c.user('organizer'), amount: 100_001 }); await c.showTrip(t); rejected(r.status()); expect(await c.balances(t)).toEqual(before); expect(await c.json('organizer', 'GET', `/trips/${t.id}/settlements`)).toEqual([]);
  },
  'VIGO-SETTLE-011': async c => {
    const t = await c.newTrip({ join: true }); const e = await c.expense(t, 200_000, 'organizer', ['organizer', 'member']);
    const pending = await c.json<Settlement>('member', 'POST', `/trips/${t.id}/settlements`, { fromMemberId: c.user('member'), toMemberId: c.user('organizer'), amount: 100_000 }, 201);
    await c.json('organizer', 'PUT', `/trips/${t.id}/expenses/${e.id}`, { ...expensePayload(c, 100_000), participantIds: [c.user('organizer'), c.user('member')] }); const before = await c.balances(t);
    rejected((await c.raw('organizer', 'PATCH', `/trips/${t.id}/settlements/${pending.id}/confirm`)).status()); expect(await c.balances(t)).toEqual(before); expect((await c.json<Settlement[]>('organizer', 'GET', `/trips/${t.id}/settlements`))[0]).toMatchObject({ amount: 100_000, status: 'PENDING_CONFIRMATION' }); await c.showTrip(t);
  },
};
