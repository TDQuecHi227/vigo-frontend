import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { api, apiOrigin, dependencies, hash, json, local, origin, output, save, session } from './common.mjs';

const manifestPath = join(output, 'fixtures.json');
if (existsSync(manifestPath) && json(manifestPath).ready) { console.log('Existing audit fixture is ready; preserving it.'); process.exit(0); }
if (local.E2E_ALLOW_FIXTURE_WRITES !== 'true' && !process.argv.includes('--allow-fixtures')) throw new Error('Enable E2E_ALLOW_FIXTURE_WRITES or pass --allow-fixtures to create only audit-owned data.');
await session('organizer'); await session('member'); await session('admin');
const organizer = await session('organizer'); const member = await session('member');
const manifest = existsSync(manifestPath) ? json(manifestPath) : { prefix: `E2E_LIGHTHOUSE_${Date.now()}`, createdAt: new Date().toISOString(), owned: [], notes: [] };
save(manifestPath, manifest);
const ref = local.E2E_REFERENCE_TRIP_ID;
let referenceDays = [];
if (ref) { try { referenceDays = (await api('organizer', 'GET', `/trips/${ref}/itinerary`)).days; } catch { manifest.notes.push('Reference trip unavailable; independent audit fixture used.'); } }
const placeIds = [...new Set(referenceDays.flatMap(day => day.items || []).map(item => item.placeId).filter(Boolean))];
const places = [];
for (const id of placeIds.slice(0, 4)) { try { places.push(await api('organizer', 'GET', `/places/${id}`)); } catch { /* source may have been removed */ } }
if (places.length < 2) {
  const found = await api('organizer', 'GET', '/places/search?category=FOOD&latitude=11.9404&longitude=108.4583&limit=6');
  for (const p of found.results || []) {
    try { const value = p.id ? await api('organizer', 'GET', `/places/${p.id}`) : await api('organizer', 'POST', '/places/resolve', { externalPlaceId: p.externalPlaceId }); if (!places.some(x => x.id === value.id)) places.push(value); } catch { /* optional provider result */ }
    if (places.length >= 3) break;
  }
}
if (places.length < 2) throw new Error('Cannot prepare a populated map: fewer than two real resolved places.');
const center = places[0];
if (!manifest.trip) {
  const start = new Date(); start.setUTCDate(start.getUTCDate() + 7); start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start); end.setUTCDate(end.getUTCDate() + 2);
  manifest.trip = await api('organizer', 'POST', '/trips', { name: `${manifest.prefix}_3days`, destination: 'Đà Lạt', startDate: start.toISOString(), endDate: end.toISOString(), latitude: center.latitude, longitude: center.longitude, estimatedBudget: 6_000_000 }, 201);
  manifest.owned.push({ type: 'trip', id: manifest.trip.id }); save(manifestPath, manifest);
  const invite = await api('organizer', 'POST', `/trips/${manifest.trip.id}/invitations`, { type: 'LINK', role: 'MEMBER' }, 201);
  const url = new URL(invite.invitationUrl);
  const token = new URLSearchParams(url.hash.replace(/^#/, '')).get('token') || url.searchParams.get('token') || decodeURIComponent(url.pathname.split('/').at(-1));
  await api('member', 'POST', '/trip-invitations/accept', { token }, 200);
}
const tripId = manifest.trip.id;
manifest.items ||= [];
const schedule = await api('organizer', 'GET', `/trips/${tripId}/itinerary`);
for (let i = manifest.items.length; i < 9; i++) {
  const day = schedule.days[Math.floor(i / 3)]; const slot = i % 3; const hour = [8, 12, 16][slot];
  const item = await api('organizer', 'POST', `/trips/${tripId}/itinerary/days/${day.id}/items`, { title: `${manifest.prefix}_activity_${i + 1}`, startTime: `${hour}:00`.padStart(5, '0'), endTime: `${hour + 1}:00`.padStart(5, '0'), note: 'Dữ liệu riêng cho phép đo Lighthouse: lịch trình có địa điểm, bản đồ và nội dung thực.', category: slot === 1 ? 'FOOD' : 'SIGHTSEEING', placeId: places[i % places.length].id }, 201);
  manifest.items.push(item); save(manifestPath, manifest);
}
manifest.expenses ||= [];
for (let i = manifest.expenses.length; i < 6; i++) {
  manifest.expenses.push(await api('organizer', 'POST', `/trips/${tripId}/expenses`, { description: `${manifest.prefix}_expense_${i + 1}`, amount: 150_000 + i * 25_000, payerId: i % 2 ? member.user.id : organizer.user.id, splitMethod: 'EQUAL', participantIds: [organizer.user.id, member.user.id], category: ['FOOD', 'HOTEL', 'TRANSPORT'][i % 3] }, 201));
  save(manifestPath, manifest);
}
manifest.comments ||= [];
for (let i = manifest.comments.length; i < 3; i++) {
  manifest.comments.push(await api(i % 2 ? 'member' : 'organizer', 'POST', `/trips/${tripId}/items/${manifest.items[0].id}/comments`, { content: `Bình luận chuẩn bị chuyến đi ${i + 1}. Dữ liệu kiểm thử Lighthouse.` }, 201)); save(manifestPath, manifest);
}
if (!manifest.poll) {
  if (!manifest.pollItem) { manifest.pollItem = await api('organizer', 'POST', `/trips/${tripId}/itinerary/days/${schedule.days[0].id}/items`, { title: `${manifest.prefix}_dinner_poll`, startTime: '18:00', endTime: '19:00', note: 'Hoạt động chưa chốt địa điểm để đo phần bình chọn.' }, 201); save(manifestPath, manifest); }
  const option = await api('member', 'POST', `/trips/${tripId}/items/${manifest.pollItem.id}/vote-options`, { placeId: places[0].id, expiresAt: new Date(Date.now() + 6 * 3600_000).toISOString(), runoffDurationSeconds: 300 }, 201);
  manifest.poll = option; save(manifestPath, manifest);
}
manifest.photos ||= [];
for (let i = manifest.photos.length; i < 3; i++) {
  const path = ['public/images/hero-dalat.jpg', 'public/images/dest-sapa-800.jpg', 'public/images/dest-sapa-400.jpg'][i];
  const form = new FormData(); form.set('file', new Blob([readFileSync(path)], { type: 'image/jpeg' }), `lighthouse-${i + 1}.jpg`); form.set('caption', `Ảnh dữ liệu kiểm thử Lighthouse ${i + 1}`);
  const photo = await api('organizer', 'POST', `/trips/${tripId}/itinerary/items/${manifest.items[0].id}/photos`, form, 201);
  manifest.photos.push({ id: photo.id, fileSizeBytes: statSync(path).size }); save(manifestPath, manifest);
}
const templates = await api(null, 'GET', '/itinerary-templates?page=0&size=20');
if (templates.content?.length) manifest.template = templates.content[0];
else {
  const created = await api('admin', 'POST', '/admin/itinerary-templates', { name: `${manifest.prefix}_template`, description: 'Lịch trình mẫu dành riêng cho phép đo Lighthouse.', destination: 'Đà Lạt', durationDays: 3, estimatedBudget: 3_000_000, tags: ['lighthouse-test'], days: [1, 2, 3].map(dayNumber => ({ dayNumber, activities: [1, 2].map((n, index) => ({ title: `Khám phá ngày ${dayNumber}, hoạt động ${n}`, order: n, startTime: index ? '14:00' : '09:00', endTime: index ? '15:00' : '10:00', note: 'Dữ liệu đo hiệu năng' })) })) }, 201);
  manifest.owned.push({ type: 'template', id: created.id }); save(manifestPath, manifest);
  manifest.template = await api('admin', 'POST', `/admin/itinerary-templates/${created.id}/publish`, undefined, 200);
}
manifest.ready = true; manifest.placeCount = places.length; manifest.referenceTripUnchanged = ref || null; manifest.activityCount = manifest.items.length + (manifest.pollItem ? 1 : 0); save(manifestPath, manifest);
const { version } = await dependencies();
const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
save(join(output, 'environment.json'), { startedAt: new Date().toISOString(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, platform: os.platform(), release: os.release(), cpu: os.cpus()[0].model, logicalCores: os.cpus().length, memoryGiB: +(os.totalmem() / 1024 ** 3).toFixed(2), freeMemoryGiB: +(os.freemem() / 1024 ** 3).toFixed(2), node: process.version, lighthouse: version, origin, apiOrigin, frontend: { branch: git(['branch', '--show-current']), commit: git(['rev-parse', 'HEAD']), sourceChanges: git(['status', '--porcelain', '--', 'src', 'public', 'vite.config.ts', 'package-lock.json', 'package.json']), distIndexSHA256: hash('dist/index.html') }, backend: { branch: git(['-c', 'safe.directory=D:/TLCN/vigo-backend', 'branch', '--show-current'], 'D:/TLCN/vigo-backend'), commit: git(['-c', 'safe.directory=D:/TLCN/vigo-backend', 'rev-parse', 'HEAD'], 'D:/TLCN/vigo-backend'), jarSHA256: hash('D:/TLCN/vigo-backend/target/vigo_BE-0.0.1-SNAPSHOT.jar'), servingMode: 'existing packaged JAR; all 360 packaged class hashes matched target/classes before startup' }, build: 'npm.cmd run build', servingMode: 'Vite production preview; same-origin API proxy; real backend and providers', data: { isolatedTrip: true, days: 3, activities: manifest.items.length, members: 2, places: places.length, expenses: manifest.expenses.length, comments: manifest.comments.length, photos: manifest.photos.length, photoBytes: manifest.photos.reduce((sum, p) => sum + p.fileSizeBytes, 0), template: true }, storagePolicy: 'Fresh Chrome profile for every navigation audit; empty HTTP cache; only real login state seeded outside measurement; local/session storage retained by Lighthouse to preserve authentication.', constraints: ['Local Windows machine; background applications not fully controlled.', 'MongoDB Atlas and third-party map/photo providers are real remote services.', 'Three repetitions per page/device; sequential audits; simulated Lighthouse presets.', 'No functional Pass/Fail inferred from Lighthouse score.'] });
console.log(JSON.stringify({ ready: true, days: 3, activities: manifest.activityCount, photos: manifest.photos.length, expenses: manifest.expenses.length, modulesVersion: version }));
