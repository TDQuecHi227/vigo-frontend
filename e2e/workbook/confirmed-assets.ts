import { expect } from '@playwright/test';
import { apiURL } from '../support/session';
import { type BookContext, type Handler } from './context';
import { jpeg, photoUpload, validUpload } from './albums';
import { isolatedUsers } from './isolated-users';
import { fixtureDatabase } from './database';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

function paddedJPEG(picture: Buffer, target: number) {
  let remaining = target - picture.length; const segments: Buffer[] = [];
  while (remaining > 0) {
    let size = Math.min(remaining, 65_537); if (remaining - size > 0 && remaining - size < 4) size -= 4;
    if (size < 4) throw new Error('Invalid JPEG target size'); const segment = Buffer.alloc(size);
    segment[0] = 0xff; segment[1] = 0xfe; segment.writeUInt16BE(size - 2, 2); segments.push(segment); remaining -= size;
  }
  return Buffer.concat([picture.subarray(0, 2), ...segments, picture.subarray(2)]);
}
function paddedPNG(picture: Buffer, target: number) {
  const payloadSize = target - picture.length - 12; expect(payloadSize).toBeGreaterThan(4);
  const chunk = Buffer.alloc(payloadSize + 12, 65); chunk.writeUInt32BE(payloadSize, 0); chunk.write('tEXt', 4, 'ascii'); chunk.write('E2E\0', 8, 'ascii');
  let crc = 0xffffffff;
  for (const byte of chunk.subarray(4, chunk.length - 4)) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0); }
  chunk.writeUInt32BE((crc ^ 0xffffffff) >>> 0, chunk.length - 4);
  return Buffer.concat([picture.subarray(0, -12), chunk, picture.subarray(-12)]);
}
async function notifications(c: BookContext, role: 'organizer' | 'member' | 'viewer') {
  return (await c.json<{ content: Array<{ id: string; tripId: string; entityId: string; read: boolean; message: string }> }>(role, 'GET', '/notifications?size=50')).content;
}
export const confirmedAssets: Record<string, Handler> = {
  'VIGO-ALBUM-002': async c => {
    const t = await c.newTrip(); const item = await c.item(t); const pngPage = await c.anonymousPage(); await pngPage.setContent(`<body style="background:#147a89">${c.tag}</body>`);
    const bytes = paddedPNG(await pngPage.screenshot({ type: 'png' }), 1024 * 1024); expect(bytes.length).toBe(1024 * 1024);
    const r = await photoUpload(c, t, item, bytes, 'vigo-1MiB.png', 'image/png'); if ([502, 503, 504].includes(r.status())) c.block(`Cloudinary upload PNG thật chưa đáp ứng: HTTP${r.status()}.`); expect(r.status()).toBe(201);
    const photo = await r.json(); expect(photo.format).toBe('png'); expect(photo.fileSizeBytes).toBe(bytes.length);
    const page = await c.showTrip(t); await page.getByRole('button', { name: `Xem album ảnh của ${item.title}`, exact: true }).click(); const img = page.locator(`#album-photo-${photo.id} img`); await expect(img).toBeVisible(); await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    const remote = await c.request.get(photo.downloadUrl); expect(remote.status()).toBe(200); expect(remote.headers()['content-type']).toMatch(/^image\/png/);
  },
  'VIGO-ALBUM-003': async c => {
    const t = await c.newTrip(); const item = await c.item(t); const base = await jpeg(c); const ids: string[] = [];
    for (let i = 0; i < 3; i++) { const p = await validUpload(c, t, item, paddedJPEG(base, 50_000 + i), `vigo-${i}.jpg`); expect(p.itineraryItemId).toBe(item.id); ids.push(p.id); }
    expect(new Set(ids).size).toBe(3); const photos = await c.json<Array<{ id: string }>>('organizer', 'GET', `/trips/${t.id}/itinerary/items/${item.id}/photos`); expect(photos.map(p => p.id).sort()).toEqual(ids.sort());
    const page = await c.showTrip(t); await page.getByRole('button', { name: `Xem album ảnh của ${item.title}`, exact: true }).click(); await expect(page.locator('[id^=album-photo-]')).toHaveCount(3);
  },
  'VIGO-ALBUM-005': async c => {
    const t = await c.newTrip(); const item = await c.item(t); const base = await jpeg(c); const maximum = 10 * 1024 * 1024;
    for (const size of [maximum - 1, maximum, maximum + 1]) {
      const r = await photoUpload(c, t, item, paddedJPEG(base, size), `boundary-${size}.jpg`); c.note(`Biên kích thước ${size} byte: HTTP${r.status()}.`);
      if ([502, 503, 504].includes(r.status())) c.block(`Cloudinary không tiếp nhận được biên ${size}byte (HTTP${r.status()}); cần phân biệt giới hạn provider với validation ứng dụng.`);
      if (size <= maximum) expect.soft(r.status(), `${size} bytes within limit`).toBe(201); else expect.soft([400, 413]).toContain(r.status());
    }
    const photos = await c.json<Array<{ fileSizeBytes: number }>>('organizer', 'GET', `/trips/${t.id}/itinerary/items/${item.id}/photos`); expect(photos).toHaveLength(2); expect(photos.every(p => p.fileSizeBytes <= maximum)).toBe(true); await c.showTrip(t);
  },
  'VIGO-ALBUM-013': async c => {
    const t = await c.newTrip({ join: true, viewer: true }); const item = await c.item(t); const bytes = await jpeg(c); const p = await validUpload(c, t, item, bytes);
    expect((await photoUpload(c, t, item, bytes, 'viewer.jpg', 'image/jpeg', 'viewer')).status()).toBe(403);
    expect((await c.raw('viewer', 'DELETE', `/trips/${t.id}/itinerary/items/${item.id}/photos/${p.id}`)).status()).toBe(403);
    const page = await c.showTrip(t, 'viewer'); await page.getByRole('button', { name: `Xem album ảnh của ${item.title}`, exact: true }).click(); await expect(page.getByRole('dialog').locator('input[type=file]')).toHaveCount(0); await expect(page.locator(`#album-photo-${p.id}`)).toBeVisible();
  },
  'VIGO-ALBUM-014': async c => {
    const t = await c.newTrip(); const item = await c.item(t); const p = await validUpload(c, t, item, await jpeg(c)); const page = await c.showTrip(t);
    try {
    const preview = await c.json<{ previewToken: string; photos?: unknown }>('organizer', 'POST', `/trips/${t.id}/itinerary/items/${item.id}/deletion-preview`);
    const r = await c.raw('organizer', 'DELETE', `/trips/${t.id}/itinerary/items/${item.id}?previewToken=${encodeURIComponent(preview.previewToken)}`);
    if ([400, 409, 422].includes(r.status())) {
      const error = await r.text(); expect(error.toLowerCase()).toMatch(/ảnh|photo|album/); c.note('Backend chặn xóa hoạt động có ảnh; thử dọn album rõ ràng trước rồi xóa hoạt động.');
      expect((await c.raw('organizer', 'DELETE', `/trips/${t.id}/itinerary/items/${item.id}/photos/${p.id}`)).ok()).toBe(true); expect((await c.removeItem(t, item)).status()).toBe(204);
    } else expect(r.status()).toBe(204);
    expect((await c.days(t)).flatMap(d => d.items)).toHaveLength(0); const state = await fixtureDatabase('inspect', t.id); c.note(`Sau xóa hoạt động, số metadata ảnh còn lại trong DB fixture: ${state.counts?.trip_photos}.`); expect(state.counts?.trip_photos).toBe(0);
    const remote = await c.request.get(p.downloadUrl);
    if(remote.status()===200) {
      const publicId=new URL(p.downloadUrl).searchParams.get('public_id');
      if(!publicId) c.block('Metadata đã được dọn; URL ký sẵn còn hạn trả 200. Chưa lấy được public_id để kiểm tra tài nguyên gốc, không dùng cache làm bằng chứng ảnh chưa bị xóa.');
      const state=async()=>JSON.parse((await promisify(execFile)(process.execPath,['e2e/tools/cloudinary-asset-state.mjs',publicId!,t.id],{windowsHide:true,timeout:15000})).stdout) as {available:boolean;status?:number};
      const first=await state();if(!first.available)c.block('Metadata đã dọn; Cloudinary Admin API chưa cho đối chiếu tài nguyên gốc. URL còn hạn có thể được cache, cần bằng chứng thêm để kết luận.');
        c.note(`Tài nguyên gốc ngay sau xóa: HTTP ${first.status}; chờ tối đa 75 giây cho tác vụ dọn chạy mỗi 30 giây trong source backend.`); await expect.poll(async()=>(await state()).status,{timeout:75000,intervals:[1000,3000,5000]}).toBe(404);
      c.note('Metadata ảnh=0 và Cloudinary resource API=404 sau xóa; URL ký sẵn cũ còn hạn có thể vẫn trả 200 từ cache. Đối chiếu tài nguyên gốc thay vì coi cache là ảnh mồ côi.');
    } else expect([400,401,403,404,410]).toContain(remote.status());
    await page.reload(); await expect(page.locator(`#timeline-item-${item.id}`)).toHaveCount(0);
    } finally {
      // API deletion checks the photo's own trip/item IDs without requiring the item to still exist.
      // Remove any orphaned fixture asset before BookContext deletes its trip and membership.
      const cleanup = await c.raw('organizer', 'DELETE', `/trips/${t.id}/itinerary/items/${item.id}/photos/${p.id}`);
      expect([200, 204, 404]).toContain(cleanup.status());
    }
  },
  'VIGO-ADMIN-001': async c => {
    const t = await c.newTrip(); await c.join(t, 'member');
    await expect.poll(async () => (await notifications(c, 'organizer')).filter(n => n.tripId === t.id).length).toBeGreaterThan(0);
    const item = await c.item(t); await c.json('member', 'PATCH', `/trips/${t.id}/itinerary/items/${item.id}`, { title: `${c.tag}_updated`, expectedVersion: item.version });
    await expect.poll(async () => (await notifications(c, 'organizer')).filter(n => n.tripId === t.id && n.entityId === item.id).length).toBeGreaterThan(0);
    expect((await notifications(c, 'viewer')).filter(n => n.tripId === t.id)).toHaveLength(0);
    const page = await c.page(); await page.goto('/notifications'); await expect(page.getByRole('heading', { name: 'Thông báo', exact: true })).toBeVisible();
  },
  'VIGO-ADMIN-002': async c => {
    const t = await c.newTrip(); await c.join(t, 'member'); const list = await notifications(c, 'organizer'); const n = list.find(x => x.tripId === t.id); expect(n).toBeTruthy();
    const page = await c.page(); await page.goto('/notifications'); const row = page.getByRole('list', { name: 'Danh sách thông báo' }).getByRole('listitem').filter({ has: page.locator(`a[href^="/trips/${t.id}"]`) }).first();
    const result = page.waitForResponse(r => r.url().endsWith(`/notifications/${n!.id}/read`) && r.request().method() === 'PATCH'); await row.getByRole('button', { name: 'Đánh dấu đã đọc', exact: true }).click(); expect((await result).status()).toBe(200);
    const first = await c.json('organizer', 'PATCH', `/notifications/${n!.id}/read`); const second = await c.json('organizer', 'PATCH', `/notifications/${n!.id}/read`); expect(second).toEqual(first); expect((await notifications(c, 'organizer')).find(x => x.id === n!.id)?.read).toBe(true); await page.reload(); await expect(row.getByText('Đã đọc', { exact: true })).toBeVisible();
  },
  'VIGO-ADMIN-010': async c => {
    const [user] = await isolatedUsers(c); const admin = await c.admin(); const headers = { Authorization: `Bearer ${admin.accessToken}` }; const status = async (value: string) => c.request.patch(apiURL(`/admin/users/${user.id}/status`), { headers, data: { status: value } });
    try {
      expect((await status('LOCKED')).status()).toBe(200);
      expect([401, 403]).toContain((await c.request.post(apiURL('/auth/login'), { data: { email: user.email, password: user.password } })).status());
      expect([401, 403]).toContain((await c.request.get(apiURL('/auth/me'), { headers: { Authorization: `Bearer ${user.session.accessToken}` } })).status());
      expect([401, 403]).toContain((await c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: user.session.refreshToken } })).status());
    } finally { expect((await status('ACTIVE')).status()).toBe(200); }
    expect((await c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: user.session.refreshToken } })).status()).toBe(401);
    expect((await c.request.post(apiURL('/auth/login'), { data: { email: user.email, password: user.password } })).status()).toBe(200);
    c.note('API khóa/mở USER fixture riêng và kiểm tra login/access/refresh hoàn tất.'); const page = await c.page(); await page.goto('/home'); c.block('Phần API đã đạt theo chính sách đã chốt; frontend chưa có màn hình quản trị tài khoản để hoàn thành các bước UI của case.');
  },
  'VIGO-ADMIN-014': async c => {
    const t = await c.newTrip(); const before = await c.json('organizer', 'GET', `/trips/${t.id}`); const report = await c.json<{ id: string }>('organizer', 'POST', '/reports', { type: 'DATA_INCIDENT', targetType: 'TRIP', targetId: t.id, description: `${c.tag}_Báo cáo thử nghiệm` }, 201); const admin = await c.admin();
    for (const status of ['PROCESSING', 'RESOLVED']) {
      const r = await c.request.patch(apiURL(`/admin/reports/${report.id}/status`), { headers: { Authorization: `Bearer ${admin.accessToken}` }, data: { status, resolutionNote: `${c.tag}_${status}` } }); expect(r.status()).toBe(200); expect(await r.json()).toMatchObject({ status, resolutionNote: `${c.tag}_${status}` });
    }
    expect(await c.json('organizer', 'GET', `/trips/${t.id}`)).toEqual(before); const state = await fixtureDatabase('inspect', t.id); expect(state.snapshot!.reportLogs.filter(l => l.action === 'REPORT_STATUS_CHANGED')).toHaveLength(2); await c.showTrip(t);
    c.note('Đã kiểm tra API chuyển trạng thái, lưu ghi chú, hai audit records và không đổi chuyến bị báo cáo.'); c.block('Frontend chưa có màn hình Admin xử lý báo cáo; đã xác minh API/audit nhưng chưa hoàn thành bước UI của case.');
  },
};
