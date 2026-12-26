import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { apiURL } from '../support/session';
import { freshSession, type BookContext, type Handler, type Trip } from './context';
import { commentPanel } from './planner';
export interface Place { id: string; externalPlaceId: string; name: string; latitude: number; longitude: number }
export interface Poll { id: string; itemId: string; createdByUserId: string; version: number; totalBallots: number; myOptionId: string | null; options: Array<{ id: string; placeId: string; voteCount: number }> }
export interface Comment { id: string; itemId: string; authorUserId: string; displayName: string; content: string; version: number }
export async function realPlace(c: BookContext): Promise<Place> {
  const path = '.qa.local/workbook-run/place.json';
  if (existsSync(path)) { const cached = JSON.parse(readFileSync(path, 'utf8')) as Place; if ((await c.raw('organizer', 'GET', `/places/${cached.id}`)).ok()) return cached; }
  const search = await c.raw('organizer', 'GET', '/places/search?q=Cho%20Da%20Lat&limit=5&latitude=11.9404&longitude=108.4583');
  if ([429, 502, 503, 504].includes(search.status())) c.block(`Dịch vụ tìm địa điểm thật chưa đáp ứng tiền điều kiện P (HTTP ${search.status()}).`);
  expect(search.status()).toBe(200); const data = await search.json() as { results: Array<{ externalPlaceId: string }> };
  if (!data.results.length) c.block('Goong không trả địa điểm đối chứng P cho từ khóa Chợ Đà Lạt.');
  const response = await c.raw('organizer', 'POST', '/places/resolve', { externalPlaceId: data.results[0].externalPlaceId });
  if ([429, 502, 503, 504].includes(response.status())) c.block(`Không resolve được địa điểm P thật (HTTP ${response.status()}).`);
  expect(response.status()).toBe(200); const place = await response.json() as Place; expect(place.id).toMatch(/^[a-f0-9]{24}$/i); writeFileSync(path, JSON.stringify(place)); return place;
}
export async function pollFixture(c: BookContext, joins = true) {
  const t = await c.newTrip({ join: joins, viewer: true }); const item = await c.item(t); const place = await realPlace(c);
  if (!joins) await c.join(t, 'member');
  const response = await c.request.post(apiURL(`/trips/${t.id}/items/${item.id}/vote-options`), { headers: { Authorization: `Bearer ${(await freshSession(c.request, 'member')).accessToken}`, 'Idempotency-Key': randomUUID() }, data: { placeId: place.id, expiresAt: new Date(Date.now() + 3600_000).toISOString(), runoffDurationSeconds: 300 } });
  expect(response.status()).toBe(201); const vote = await response.json() as Poll; return { t, item, place, vote };
}
export const getPoll = (c: BookContext, t: Trip, vote: Poll, role: 'organizer' | 'member' = 'organizer') => c.json<Poll>(role, 'GET', `/trips/${t.id}/votes/${vote.id}`);
export const ballot = (c: BookContext, t: Trip, vote: Poll, role: 'organizer' | 'member' | 'viewer' = 'member') => c.raw(role, 'PUT', `/trips/${t.id}/votes/${vote.id}/ballot`, { optionId: vote.options[0].id, expectedVersion: vote.version });
export const votes: Record<string, Handler> = {
  'VIGO-VOTE-001': async c => {
    const t = await c.newTrip({ join: true, viewer: true }); const item = await c.item(t); const page = await c.showTrip(t, 'member'); const panel = await commentPanel(page, item); const content = `Địa điểm này rất đẹp — ${c.tag}`; await panel.getByPlaceholder('Viết bình luận cho hoạt động này...').fill(content); const result = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith(`/items/${item.id}/comments`)); await panel.getByTitle('Gửi bình luận', { exact: true }).click(); expect((await result).status()).toBe(201); await page.reload(); const reopened = await commentPanel(page, item); await expect(reopened.getByText(content, { exact: true })).toBeVisible();
    const list = await c.json<{ content: Comment[] }>('member', 'GET', `/trips/${t.id}/items/${item.id}/comments`); expect(list.content).toHaveLength(1); expect(list.content[0]).toMatchObject({ content, itemId: item.id, authorUserId: c.user('member') }); await expect(reopened.getByText(`${list.content[0].displayName}:`, { exact: true })).toBeVisible();
  },
  'VIGO-VOTE-002': async c => {
    const t = await c.newTrip({ join: true, viewer: true }); const item = await c.item(t); const page = await c.showTrip(t, 'member'); const panel = await commentPanel(page, item);
    for (const content of ['', '   ']) { await panel.getByPlaceholder('Viết bình luận cho hoạt động này...').fill(content); await expect(panel.getByTitle('Gửi bình luận', { exact: true })).toBeDisabled(); expect((await c.raw('member', 'POST', `/trips/${t.id}/items/${item.id}/comments`, { content })).status()).toBe(400); } expect((await c.json<{ content: Comment[] }>('member', 'GET', `/trips/${t.id}/items/${item.id}/comments`)).content).toHaveLength(0);
  },
  'VIGO-VOTE-003': async c => {
    const t = await c.newTrip({ join: true, viewer: true }); const item = await c.item(t); const content = '<script>alert(1)</script>'; await c.json('member', 'POST', `/trips/${t.id}/items/${item.id}/comments`, { content }, 201); const page = await c.page(); let executed = false; page.on('dialog', d => { executed = true; void d.dismiss(); }); await page.goto(`/trips/${t.id}`); let panel = await commentPanel(page, item); await expect(panel.getByText(content, { exact: true })).toBeVisible(); expect(await panel.locator('script').count()).toBe(0); await page.reload(); panel = await commentPanel(page, item); await expect(panel.getByText(content, { exact: true })).toBeVisible(); expect(executed).toBe(false);
  },
  'VIGO-VOTE-007': async c => {
    const t = await c.newTrip({ join: true, viewer: true }); const item = await c.item(t); const place = await realPlace(c); const page = await c.showTrip(t, 'member'); const card = page.locator(`#timeline-item-${item.id}`); await card.locator('input[type=search]').fill('Chợ Đà Lạt'); await card.getByRole('button', { name: new RegExp(`^Đề xuất `) }).first().click(); const detail = page.getByRole('region',{name:/^Chi tiết /}); await expect(detail).toBeVisible(); const result = page.waitForResponse(r => r.url().includes(`/items/${item.id}/vote-options`) && r.request().method() === 'POST'); await detail.getByRole('button', { name: 'Mở bình chọn', exact: true }).click(); const response = await result; expect(response.status()).toBe(201); const vote = await response.json() as Poll; expect(vote.itemId).toBe(item.id); expect(vote.createdByUserId).toBe(c.user('member')); expect(vote.options).toHaveLength(1); await page.reload(); await page.getByRole('button', { name: /^(?:Mở )?Thảo luận/i }).click(); await expect(page.getByText(item.title, { exact: true }).last()).toBeVisible(); expect((await getPoll(c, t, vote)).options).toHaveLength(1); c.note(`Đã chọn địa điểm thật qua popup UI mới, mở bình chọn và reload; địa điểm đối chứng sẵn có: ${place.name}.`);
  },
  'VIGO-VOTE-008': async c => { const f = await pollFixture(c); expect((await c.removeItem(f.t, f.item)).status()).toBe(204); const response = await c.raw('member', 'POST', `/trips/${f.t.id}/items/${f.item.id}/vote-options`, { placeId: f.place.id, expiresAt: new Date(Date.now() + 3600_000).toISOString() }); expect([404, 410]).toContain(response.status()); expect((await c.days(f.t)).flatMap(d => d.items)).toHaveLength(0); },
  'VIGO-VOTE-010': async c => {
    const f = await pollFixture(c); expect(f.vote.totalBallots).toBe(0); const page = await c.showTrip(f.t, 'member'); await page.getByRole('button', { name: /^(?:Mở )?Thảo luận/i }).click(); const option = page.getByRole('button').filter({ hasText: f.place.name }).last(); await expect(option).toBeEnabled({ timeout: 25000 }); const result = page.waitForResponse(r => r.url().endsWith(`/votes/${f.vote.id}/ballot`) && r.request().method() === 'PUT'); await option.click(); expect((await result).status()).toBe(200); await page.reload(); await page.getByRole('button', { name: /^(?:Mở )?Thảo luận/i }).click(); const final = await getPoll(c, f.t, f.vote, 'member'); expect(final.totalBallots).toBe(1); expect(final.myOptionId).toBe(final.options[0].id); expect(final.options[0].voteCount).toBe(1); await expect(page.getByTitle('1 người bình chọn', { exact: true })).toBeVisible();
  },
  'VIGO-VOTE-011': async c => { const f = await pollFixture(c); expect((await ballot(c, f.t, f.vote)).status()).toBe(200); const fresh = await getPoll(c, f.t, f.vote, 'member'); expect((await ballot(c, f.t, fresh)).status()).toBe(200); const final = await getPoll(c, f.t, fresh, 'member'); expect(final.totalBallots).toBe(1); expect(final.options[0].voteCount).toBe(1); },
  'VIGO-VOTE-012': async c => { const f = await pollFixture(c); const responses = await Promise.all([ballot(c, f.t, f.vote), ballot(c, f.t, f.vote)]); c.note(`Hai yêu cầu cùng người dùng: ${responses.map(r => r.status()).join(', ')}.`); expect(responses.some(r => r.ok())).toBe(true); expect(responses.every(r => [200, 409].includes(r.status()))).toBe(true); const final = await getPoll(c, f.t, f.vote, 'member'); expect(final.totalBallots).toBe(1); expect(final.options[0].voteCount).toBe(1); expect(final.myOptionId).toBe(final.options[0].id); },
  'VIGO-VOTE-013': async c => { const f = await pollFixture(c); const responses = await Promise.all([ballot(c, f.t, f.vote, 'organizer'), ballot(c, f.t, f.vote, 'member')]); c.note(`Hai tài khoản bỏ phiếu cùng version: ${responses.map(r => r.status()).join(', ')}; không tự gửi lại thay cho bước đồng thời của Excel.`); const final = await getPoll(c, f.t, f.vote); expect(final.totalBallots, 'Tổng phiếu sau hai yêu cầu đồng thời A/B').toBe(2); expect(final.options[0].voteCount).toBe(2); for (const role of ['organizer', 'member'] as const) expect((await getPoll(c, f.t, f.vote, role)).myOptionId).toBe(final.options[0].id); },
  'VIGO-VOTE-015': async c => { const f = await pollFixture(c); expect((await c.removeItem(f.t, f.item)).status()).toBe(204); expect([404, 410]).toContain((await ballot(c, f.t, f.vote)).status()); expect((await c.days(f.t)).flatMap(d => d.items)).toHaveLength(0); c.note('Xóa hoạt động chứa đề xuất để thu hồi cả cuộc bình chọn; bỏ phiếu bằng voteId cũ bị từ chối.'); },
  'VIGO-VOTE-016': async c => {
    const f = await pollFixture(c, false); const before = await getPoll(c, f.t, f.vote);
    for (const [method, path, data] of [['POST', `/items/${f.item.id}/comments`, { content: 'Forbidden' }], ['POST', `/items/${f.item.id}/vote-options`, { placeId: f.place.id, expectedVersion: f.vote.version }], ['PUT', `/votes/${f.vote.id}/ballot`, { optionId: f.vote.options[0].id, expectedVersion: f.vote.version }]] as const) expect((await c.raw('viewer', method, `/trips/${f.t.id}${path}`, data)).status()).toBe(403);
    expect(await getPoll(c, f.t, f.vote)).toEqual(before); expect((await c.json<{ content: Comment[] }>('organizer', 'GET', `/trips/${f.t.id}/items/${f.item.id}/comments`)).content).toHaveLength(0);
  },
};
