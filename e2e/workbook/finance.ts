import { expect } from '@playwright/test';
import { apiURL } from '../support/session';
import { type BookContext, type Handler, type Trip, type Expense, type Balance, type Settlement } from './context';

const payload = (c: BookContext, amount = 300_000) => ({ description: `${c.tag}_expense`, amount, payerId: c.user('organizer'), splitMethod: 'EQUAL', participantIds: ['organizer', 'member', 'viewer'].map((r) => c.user(r as 'organizer' | 'member' | 'viewer')), category: 'FOOD' });
const nets = (balance: Balance) => Object.fromEntries(balance.members.map((m) => [m.userId, m.netBalance]));
async function equalUI(c: BookContext, amount: number) {
  const trip = await c.newTrip({ join: true }); const page = await c.showTrip(trip);
  await page.getByRole('button', { name: 'Thêm chi phí', exact: true }).click(); const dialog = page.getByRole('dialog');
  await dialog.locator('input[inputmode="numeric"]').fill(String(amount)); await dialog.getByPlaceholder('Tên khoản chi (vd: Ăn sáng)').fill(`${c.tag}_expense`);
  const result = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith(`/trips/${trip.id}/expenses`));
  await dialog.getByRole('button', { name: 'Lưu khoản chi', exact: true }).click(); const response = await result; expect(response.status()).toBe(201); const expense = await response.json() as Expense;
  await page.reload(); await expect(page.getByText(expense.description, { exact: true })).toBeVisible(); return { trip, expense, page };
}
async function ratioUI(c: BookContext) {
  const trip = await c.newTrip({ join: true }); const page = await c.showTrip(trip); await page.getByRole('button', { name: 'Thêm chi phí', exact: true }).click();
  const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
  c.note('Đã mở form chi phí trên Chrome, kiểm tra chức năng nhập tỷ lệ phần trăm trước khi thử các vector của case.');
  expect((await dialog.innerText()).toLowerCase(), 'Form cần hỗ trợ nhập tỷ lệ để thực hiện case chia theo tỷ lệ').toMatch(/tỷ lệ|phần trăm|percentage/);
}
async function invalidExpense(c: BookContext, trip: Trip, data: unknown) {
  const response = await c.raw('organizer', 'POST', `/trips/${trip.id}/expenses`, data); expect(response.status()).toBe(400);
  expect(await c.json<Expense[]>('organizer', 'GET', `/trips/${trip.id}/expenses`)).toHaveLength(0);
}
export const financeBlocks: Record<string, string> = {};
export const expenses: Record<string, Handler> = {
  'VIGO-EXP-001': async (c) => { const { expense } = await equalUI(c, 300_000); expect(expense.shares.map((s) => s.amount)).toEqual([100_000, 100_000, 100_000]); expect(expense.shares.reduce((sum, s) => sum + s.amount, 0)).toBe(300_000); c.note('Nhập/lưu chi phí qua UI; reload và API xác nhận ba phần 100.000, tổng 300.000 đồng.'); },
  'VIGO-EXP-002': async (c) => { const { expense } = await equalUI(c, 100_000); expect(expense.shares.map((s) => s.amount).sort((a, b) => a - b)).toEqual([33_333, 33_333, 33_334]); },
  'VIGO-EXP-004': ratioUI,
  'VIGO-EXP-005': ratioUI,
  'VIGO-EXP-007': ratioUI,
  'VIGO-EXP-009': async (c) => { const trip = await c.newTrip({ join: true }); await invalidExpense(c, trip, payload(c, 300_000.5)); c.note('Gửi số tiền thập phân trực tiếp; yêu cầu bị từ chối và không có khoản chi.'); },
  'VIGO-EXP-011': async (c) => { const trip = await c.newTrip({ join: true }); await invalidExpense(c, trip, { ...payload(c), participantIds: [] }); },
  'VIGO-EXP-012': async (c) => {
    const t = await c.newTrip({ join: true }); const r = await c.raw('organizer', 'POST', `/trips/${t.id}/expenses`, { ...payload(c), participantIds: [c.user('organizer'), c.user('member'), c.user('member')] });
    if (r.status() === 201) { const expense = await r.json() as Expense; expect(expense.shares).toHaveLength(2); expect(new Set(expense.shares.map((s) => s.memberId)).size).toBe(2); expect(expense.shares.reduce((sum, s) => sum + s.amount, 0)).toBe(300_000); }
    else { expect(r.status()).toBe(400); expect(await c.json<Expense[]>('organizer', 'GET', `/trips/${t.id}/expenses`)).toHaveLength(0); }
    c.note('Danh sách có B lặp không được tính B hai lần hoặc tạo khoản chi sai tổng.');
  },
  'VIGO-EXP-013': async (c) => {
    const t = await c.newTrip(); await c.join(t, 'member');
    await invalidExpense(c, t, { ...payload(c), payerId: c.user('viewer'), participantIds: [c.user('organizer')] });
    await invalidExpense(c, t, { ...payload(c), participantIds: [c.user('organizer'), c.user('viewer')] });
  },
  'VIGO-EXP-014': async (c) => {
    const t = await c.newTrip({ join: true }); const expense = await c.expense(t); const page = await c.showTrip(t);
    await page.getByText(expense.description, { exact: true }).click(); const dialog = page.getByRole('dialog'); await dialog.locator('input[inputmode="numeric"]').fill('450000');
    const result = page.waitForResponse((r) => r.request().method() === 'PUT' && r.url().endsWith(`/expenses/${expense.id}`)); await dialog.getByRole('button', { name: 'Lưu khoản chi', exact: true }).click(); expect((await result).status()).toBe(200);
    const after = (await c.json<Expense[]>('organizer', 'GET', `/trips/${t.id}/expenses`)).find((e) => e.id === expense.id)!;
    expect(after.shares.map((s) => s.amount)).toEqual([150_000, 150_000, 150_000]); const balance = await c.balances(t); expect(balance.totalSpent).toBe(450_000); expect(Object.values(nets(balance)).reduce((a, b) => a + b, 0)).toBe(0);
  },
  'VIGO-EXP-015': async (c) => {
    const t = await c.newTrip({ join: true }); const expense = await c.expense(t); const page = await c.showTrip(t);
    page.once('dialog', (d) => d.accept()); const result = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().endsWith(`/expenses/${expense.id}`));
    await page.getByTitle('Xóa khoản chi', { exact: true }).click(); expect((await result).status()).toBe(204);
    expect(await c.json<Expense[]>('organizer', 'GET', `/trips/${t.id}/expenses`)).toHaveLength(0); const balance = await c.balances(t); expect(balance.totalSpent).toBe(0); expect(Object.values(nets(balance)).every((v) => v === 0)).toBe(true);
  },
  'VIGO-EXP-016': async (c) => {
    const t = await c.newTrip({ join: true, viewer: true }); const e = await c.expense(t, 300_000, 'organizer', ['organizer', 'member']); const before = await c.balances(t);
    for (const [method, path, data] of [['POST', `/trips/${t.id}/expenses`, payload(c)], ['PUT', `/trips/${t.id}/expenses/${e.id}`, payload(c, 450_000)], ['DELETE', `/trips/${t.id}/expenses/${e.id}`, undefined]] as const) expect((await c.raw('viewer', method, path, data)).status()).toBe(403);
    expect(nets(await c.balances(t))).toEqual(nets(before)); expect((await c.balances(t)).totalSpent).toBe(before.totalSpent);
  },
  'VIGO-EXP-017': async (c) => { const t = await c.newTrip(); const e = await c.expense(t, 300_000, 'organizer', ['organizer']); for (const method of ['GET', 'PUT', 'DELETE']) expect((await c.raw('member', method, method === 'GET' ? `/trips/${t.id}/expenses` : `/trips/${t.id}/expenses/${e.id}`, method === 'PUT' ? payload(c, 450_000) : undefined)).status()).toBe(403); expect((await c.balances(t)).totalSpent).toBe(300_000); },
  'VIGO-EXP-018': async (c) => {
    const t = await c.newTrip({ join: true }); const e = await c.expense(t);
    const results = await Promise.all([c.raw('organizer', 'PUT', `/trips/${t.id}/expenses/${e.id}`, payload(c, 450_000)), c.raw('organizer', 'PUT', `/trips/${t.id}/expenses/${e.id}`, payload(c, 600_000))]);
    c.note(`Hai sửa đồng thời trả ${results.map((r) => r.status()).join(', ')}.`);
    const final = (await c.json<Expense[]>('organizer', 'GET', `/trips/${t.id}/expenses`))[0]; expect((await c.balances(t)).totalSpent).toBe(final.amount);
    expect(results.some((r) => r.status() === 409), 'Không được ghi đè âm thầm hai sửa cùng dữ liệu mà không có thông báo xung đột').toBe(true);
  },
  'VIGO-EXP-019': async (c) => { const t = await c.newTrip({ join: true }); await c.expense(t); const balance = await c.balances(t); expect(nets(balance)).toEqual({ [c.user('organizer')]: 200_000, [c.user('member')]: -100_000, [c.user('viewer')]: -100_000 }); },
  'VIGO-EXP-020': async (c) => { const { t, balance } = await twoExpenses(c); expect(nets(balance)).toEqual({ [c.user('organizer')]: 150_000, [c.user('member')]: 0, [c.user('viewer')]: -150_000 }); await c.showTrip(t); },
  'VIGO-EXP-021': async (c) => { const { balance } = await twoExpenses(c); expect(balance.suggestedTransfers).toHaveLength(1); expect(balance.suggestedTransfers[0]).toMatchObject({ fromUserId: c.user('viewer'), toUserId: c.user('organizer'), amount: 150_000 }); },
  'VIGO-EXP-022': async (c) => {
    const t = await c.newTrip({ join: true }); const admin = await c.admin(); const token = await c.invitation(t);
    expect((await c.request.post(apiURL('/trip-invitations/accept'), { headers: { Authorization: `Bearer ${admin.accessToken}` }, data: { token } })).status()).toBe(200);
    await c.expense(t, 80_000, 'organizer', ['viewer']);
    for (const [amount, payer] of [[20_000, c.user('organizer')], [50_000, c.user('member')]] as const) await c.json('organizer', 'POST', `/trips/${t.id}/expenses`, { ...payload(c, amount), payerId: payer, participantIds: [admin.user.id] }, 201);
    const balance = await c.balances(t); const values = nets(balance); expect(values).toEqual({ [c.user('organizer')]: 100_000, [c.user('member')]: 50_000, [c.user('viewer')]: -80_000, [admin.user.id]: -70_000 });
    expect(balance.suggestedTransfers.reduce((sum, r) => sum + r.amount, 0)).toBe(150_000);
    for (const transfer of balance.suggestedTransfers) { expect(transfer.amount).toBeGreaterThan(0); expect(transfer.fromUserId).not.toBe(transfer.toUserId); values[transfer.fromUserId] += transfer.amount; values[transfer.toUserId] -= transfer.amount; } expect(Object.values(values).every((value) => value === 0)).toBe(true);
  },
  'VIGO-EXP-023': async (c) => { const t = await c.newTrip({ join: true }); const balance = await c.balances(t); expect(balance.suggestedTransfers).toEqual([]); expect(Object.values(nets(balance)).every((value) => value === 0)).toBe(true); },
  'VIGO-EXP-024': async (c) => { const t = await c.newTrip({ join: true }); for (const amount of [100_000, 100_001, 100_002, 100_007]) { const expense = await c.expense(t, amount); expect(expense.shares.every((s) => Number.isInteger(s.amount))).toBe(true); expect(expense.shares.reduce((sum, s) => sum + s.amount, 0)).toBe(amount); } expect(Object.values(nets(await c.balances(t))).reduce((sum, n) => sum + n, 0)).toBe(0); },
};

async function twoExpenses(c: BookContext) { const t = await c.newTrip({ join: true }); await c.expense(t, 300_000); await c.expense(t, 150_000, 'member'); return { t, balance: await c.balances(t) }; }
async function debt(c: BookContext) { const t = await c.newTrip({ join: true }); await c.expense(t, 200_000, 'organizer', ['organizer', 'member']); return t; }
async function transfer(c: BookContext, t: Trip, amount = 100_000) { return c.json<Settlement>('member', 'POST', `/trips/${t.id}/settlements`, { fromMemberId: c.user('member'), toMemberId: c.user('organizer'), amount, note: c.tag }, 201); }
export const settlements: Record<string, Handler> = {
  'VIGO-SETTLE-001': async (c) => { const t = await debt(c); const s = await transfer(c, t); expect(s.status).toBe('PENDING_CONFIRMATION'); expect(await c.json<Settlement[]>('organizer', 'GET', `/trips/${t.id}/settlements`)).toHaveLength(1); expect(nets(await c.balances(t))[c.user('member')]).toBe(-100_000); c.note('Chỉ ghi nhận chờ xác nhận, chưa thay đổi công nợ và không có tích hợp chuyển tiền thật.'); },
  'VIGO-SETTLE-002': async (c) => { const t = await debt(c); const s = await transfer(c, t); const after = await c.json<Settlement>('organizer', 'PATCH', `/trips/${t.id}/settlements/${s.id}/confirm`); expect(after.status).toBe('CONFIRMED'); expect(Object.values(nets(await c.balances(t))).every((v) => v === 0)).toBe(true); },
  'VIGO-SETTLE-003': async (c) => { const t = await debt(c); const s = await transfer(c, t, 40_000); await c.json('organizer', 'PATCH', `/trips/${t.id}/settlements/${s.id}/confirm`); const values = nets(await c.balances(t)); expect(values[c.user('organizer')]).toBe(60_000); expect(values[c.user('member')]).toBe(-60_000); },
  'VIGO-SETTLE-005': async (c) => { const t = await debt(c); const before = nets(await c.balances(t)); for (const amount of [-1, 0, 1.5]) expect((await c.raw('member', 'POST', `/trips/${t.id}/settlements`, { toMemberId: c.user('organizer'), amount })).status()).toBe(400); expect(nets(await c.balances(t))).toEqual(before); expect(await c.json<Settlement[]>('organizer', 'GET', `/trips/${t.id}/settlements`)).toHaveLength(0); },
  'VIGO-SETTLE-006': async (c) => { const t = await debt(c); expect((await c.raw('member', 'POST', `/trips/${t.id}/settlements`, { toMemberId: c.user('member'), amount: 10_000 })).status()).toBe(400); expect(await c.json<Settlement[]>('organizer', 'GET', `/trips/${t.id}/settlements`)).toHaveLength(0); },
  'VIGO-SETTLE-007': async (c) => { const t = await debt(c); const s = await transfer(c, t); const before = nets(await c.balances(t)); expect((await c.raw('viewer', 'PATCH', `/trips/${t.id}/settlements/${s.id}/confirm`)).status()).toBe(403); expect(nets(await c.balances(t))).toEqual(before); expect((await c.json<Settlement[]>('organizer', 'GET', `/trips/${t.id}/settlements`))[0].status).toBe('PENDING_CONFIRMATION'); },
  'VIGO-SETTLE-008': async (c) => { const t = await debt(c); const s = await transfer(c, t); await c.json('organizer', 'PATCH', `/trips/${t.id}/settlements/${s.id}/confirm`); const again = await c.raw('organizer', 'PATCH', `/trips/${t.id}/settlements/${s.id}/confirm`); expect([200, 400, 409]).toContain(again.status()); expect(Object.values(nets(await c.balances(t))).every((v) => v === 0)).toBe(true); },
  'VIGO-SETTLE-009': async (c) => { const t = await debt(c); const before = nets(await c.balances(t)); expect((await c.raw('organizer', 'PATCH', `/trips/${t.id}/settlements/000000000000000000000099/confirm`)).status()).toBe(404); expect(nets(await c.balances(t))).toEqual(before); },
  'VIGO-SETTLE-010': async (c) => { const t = await c.newTrip(); await c.join(t, 'member'); expect((await c.raw('member', 'POST', `/trips/${t.id}/settlements`, { toMemberId: c.user('viewer'), amount: 100_000 })).status()).toBe(400); expect(await c.json<Settlement[]>('organizer', 'GET', `/trips/${t.id}/settlements`)).toHaveLength(0); },
};
