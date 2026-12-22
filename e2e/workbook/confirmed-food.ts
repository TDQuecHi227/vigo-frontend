import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import { apiURL } from '../support/session';
import { expect } from '@playwright/test';
import { type BookContext, type Handler, type Item, type Trip } from './context';
import { fixtureDatabase } from './database';

interface FoodResult {
  radiusMeters: number; mealSlot: string;
  anchor: { source: string; latitude: number | null; longitude: number | null };
  suggestions: Array<{ placeId: string; name: string; latitude: number; longitude: number; distanceMeters: number | null; score: number }>;
}
async function fixture(c: BookContext) {
  let t = await c.newTrip();
  t = await c.json<Trip>('organizer', 'PATCH', `/trips/${t.id}`, { destination: `E2E ${t.id}`, expectedCollaborationVersion: t.collaborationVersion });
  await fixtureDatabase('seed-food', t.id); const day = (await c.days(t))[0];
  const item = await c.json<Item>('organizer', 'POST', `/trips/${t.id}/itinerary/days/${day.id}/items`, { title: `${c.tag}_meal`, startTime: '12:00', endTime: '13:00' }, 201);
  const query = async (extra = '') => c.json<FoodResult>('organizer', 'GET', `/trips/${t.id}/itinerary/items/${item.id}/food-suggestions?limit=20&radiusMeters=3000${extra}`);
  c.note('Dữ liệu đối chứng: 12 quán curated dưới destinationKey E2E riêng, không nhập vào Đà Lạt thật. Q0 mở 11–14 giá99.999; Q1 mở17–22 giá100.000; Q2 mở20–02 giá100.001.');
  return { t, item, query };
}
export async function unitRules(c: BookContext, mode: 'food' | 'roles') {
  const result = await promisify(execFile)(process.execPath, [resolve('e2e/tools/unit-rules.mjs'), mode], { timeout: 40_000, windowsHide: true });
  const data = JSON.parse(result.stdout.trim()); expect(data.ok).toBe(true); c.note(`Unit backend thật (${mode}): ${data.assertions} assertions đạt, oracle độc lập, không mock response thành kết quả unit.`);
}
export const confirmedFood: Record<string, Handler> = {
  'VIGO-FOOD-002': async c => {
    const f = await fixture(c); const data = await f.query(); expect(data.suggestions).toHaveLength(12);
    const radians = (n: number) => n * Math.PI / 180;
    for (const q of data.suggestions) {
      const a = Math.sin(radians(q.latitude - 11.9404) / 2) ** 2 + Math.cos(radians(11.9404)) * Math.cos(radians(q.latitude)) * Math.sin(radians(q.longitude - 108.4583) / 2) ** 2;
      const distance = Math.round(6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))); expect(q.distanceMeters).toBe(distance);
      const distanceScore = distance <= 3000 ? 1 - .85 * distance / 3000 : .15 * Math.exp(-(distance - 3000) / 3000);
      const mealScore = q.name === 'E2E_Q3' ? .5 : 1;
      expect(q.score).toBe(Math.round((.6 * distanceScore + .4 * mealScore) * 1000) / 10);
    }
    expect(data.suggestions.map(q => q.score)).toEqual(data.suggestions.map(q => q.score).sort((a, b) => b - a)); await c.showTrip(f.t);
  },
  'VIGO-FOOD-003': async c => {
    const f = await fixture(c); const before = await f.query(); const after = await f.query('&distanceWeight=0.2&mealWeight=0.8'); await c.showTrip(f.t);
    c.note('Gửi hai bộ trọng số 60/40 và20/80 trên cùng dữ liệu; tham số không được hỗ trợ không thể coi là đã đổi cấu hình.');
    expect(after.suggestions.map(q => q.score), 'Trọng số phải có cơ chế cấu hình thật và áp dụng request mới').not.toEqual(before.suggestions.map(q => q.score));
  },
  'VIGO-FOOD-004': async c => {
    const f = await fixture(c); const data = await f.query('&budget=100000'); await c.showTrip(f.t);
    expect(data.suggestions.some(q => q.name === 'E2E_Q0')).toBe(true); expect(data.suggestions.some(q => q.name === 'E2E_Q1')).toBe(true);
    expect(data.suggestions.some(q => q.name === 'E2E_Q2'), 'Giá đối chứng100001 vượt ngân sách100000 phải bị loại; thiếu trường giá VND là thiếu tính năng').toBe(false);
  },
  'VIGO-FOOD-005': async c => {
    const f = await fixture(c); const data = await f.query(); await c.showTrip(f.t);
    expect(data.suggestions.some(q => q.name === 'E2E_Q0')).toBe(true);
    expect(data.suggestions.some(q => q.name === 'E2E_Q1'), 'Q1 đóng lúc12h phải bị loại khi có giờ17–22').toBe(false);
  },
  'VIGO-FOOD-006': async c => {
    const f = await fixture(c); const item = await c.json<Item>('organizer', 'PATCH', `/trips/${f.t.id}/itinerary/items/${f.item.id}`, { startTime: '11:00', endTime: '12:00', expectedVersion: f.item.version });
    expect((await f.query()).suggestions.some(q => q.name === 'E2E_Q0')).toBe(true);
    await c.json<Item>('organizer', 'PATCH', `/trips/${f.t.id}/itinerary/items/${item.id}`, { startTime: '14:00', endTime: '15:00', expectedVersion: item.version });
    const atClose = await f.query(); await c.showTrip(f.t); expect(atClose.suggestions.some(q => q.name === 'E2E_Q0'), '14h đúng giờ đóng, khoảng mở [11,14)').toBe(false);
  },
  'VIGO-FOOD-007': async c => {
    const f = await fixture(c); await c.json('organizer', 'PATCH', `/trips/${f.t.id}/itinerary/items/${f.item.id}`, { startTime: '01:00', endTime: '02:00', expectedVersion: f.item.version }); const data = await f.query(); await c.showTrip(f.t);
    expect(data.suggestions.some(q => q.name === 'E2E_Q2')).toBe(true); expect(data.suggestions.some(q => q.name === 'E2E_Q0'), 'Positive control quán qua đêm mở phải đi kèm loại quán chỉ mở11–14').toBe(false);
  },
  'VIGO-FOOD-010': async c => {
    const f = await fixture(c); expect((await f.query()).anchor).toMatchObject({ source: 'TRIP_CENTER', latitude: 11.9404, longitude: 108.4583 });
    await fixtureDatabase('clear-anchor', f.t.id); const data = await f.query(); expect(data.anchor).toMatchObject({ source: 'NONE', latitude: null, longitude: null }); expect(data.suggestions.every(q => q.distanceMeters === null)).toBe(true); await c.showTrip(f.t);
  },
  'VIGO-MAP-006': async c => {
    const t = await c.newTrip(); const item = await c.item(t); const page = await c.showTrip(t);
    const card = page.locator(`#timeline-item-${item.id}`); await expect(card.locator('input[type=search]')).toBeVisible();
    c.note('Đã mở tìm địa điểm thật trên Chrome. Kiểm tra có bộ lọc tiền VND trước khi nhập vector99.999/100.000/100.001; không suy diễn priceLevel là tiền.');
    expect((await card.innerText()).toLowerCase(), 'Thiếu bộ lọc ngân sách VND cho tìm địa điểm').toMatch(/ngân sách|giá tối đa|chi phí tối đa/);
  },
  'VIGO-MAP-005': async c => {
    const t = await c.newTrip(); const item = await c.item(t); const page = await c.showTrip(t); const card = page.locator(`#timeline-item-${item.id}`); await expect(card.locator('input[type=search]')).toBeVisible();
    expect((await card.innerText()).toLowerCase(), 'Bộ lọc danh mục/ẩm thực cần khả dụng trước khi đối chiếu loại kết quả').toMatch(/danh mục|loại ẩm thực|nhà hàng|ăn uống/);
  },
  'VIGO-E2E-010': async c => { await unitRules(c, 'food'); await confirmedFood['VIGO-FOOD-007'](c); },
  'VIGO-E2E-011': async c => {
    await unitRules(c, 'roles'); const t = await c.newTrip({ join: true, viewer: true }); const item = await c.item(t);
    expect((await c.raw('viewer', 'PATCH', `/trips/${t.id}/itinerary/items/${item.id}`, { title: 'denied', expectedVersion: item.version })).status()).toBe(403);
    const admin = await c.admin(); expect((await c.request.get(apiURL(`/trips/${t.id}/itinerary`), { headers: { Authorization: `Bearer ${admin.accessToken}` } })).status()).toBe(403);
    c.note('Admin hệ thống không thuộc chuyến E2E vẫn bị guard nhóm từ chối403; unit bao phủ read/write ba role và default deny.'); await c.showTrip(t, 'viewer');
  },
};
