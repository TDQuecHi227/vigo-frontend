import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import axios from 'axios';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const storage = new Map([
  ['vigo_user_info', JSON.stringify({ id: 'user-a', displayName: 'Người thử nghiệm', email: 'qa@example.invalid' })],
  ['vigo_access_token', 'qa-access-token'],
]);
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) };
globalThis.window = new EventTarget();
const vite = await createServer({ configFile: false, envDir: false, plugins: [react()], optimizeDeps: { noDiscovery: true, include: [] }, resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule('/src/' + file);
const rules = await load('features/photos/utils/photoRules.ts');
const { photoApi } = await load('features/photos/api/photoApi.ts');
const { fetchPhotoFile } = await load('features/photos/api/photoDownload.ts');
const { axiosClient } = await load('lib/axiosClient.ts');
const { photoKeys } = await load('features/photos/hooks/usePhotos.ts');
const { useAuthStore } = await load('features/auth/stores/authStore.ts');
const { default: ActivityPhotosModal } = await load('features/photos/components/ActivityPhotosModal.tsx');
const { PhotoGrid } = await load('features/photos/components/PhotoGrid.tsx');
const { PhotoViewer } = await load('features/photos/components/PhotoViewer.tsx');
const { PhotoDownload } = await load('features/photos/components/PhotoDownload.tsx');
const { PhotoImage } = await load('features/photos/components/PhotoImage.tsx');
const { PhotoDeleteConfirmation } = await load('features/photos/components/PhotoDeleteConfirmation.tsx');
const { TimelineDaySection } = await load('features/trip-planner/components/TimelineDaySection.tsx');
const now = Date.parse('2026-12-05T10:00:00Z');
const photo = {
  id: 'photo-a', tripId: 'trip-a', itineraryItemId: 'item-a', uploaderUserId: 'user-a',
  downloadUrl: 'https://api.cloudinary.com/v1_1/qa/image/download?public_id=test-photo&signature=test-only',
  downloadUrlExpiresAt: '2026-12-05T10:05:00Z', format: 'jpg', fileSizeBytes: 2048, width: 800, height: 600, caption: 'Khoảnh khắc bên biển', createdAt: '2026-12-05T09:00:00Z',
};
const reply = (config, data, status = 200) => ({ config, data, status, statusText: String(status), headers: {} });
function render(element, configure = () => {}) {
  useAuthStore.setState({ user: { id: 'user-a', displayName: 'Người thử nghiệm' }, isAuthenticated: true });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false, staleTime: Infinity, gcTime: 0 } } });
  configure(client);
  try { return renderToStaticMarkup(h(QueryClientProvider, { client }, element)); }
  finally { client.clear(); }
}
const albumKey = photoKeys.album('trip-a', 'item-a', 'user-a');
const modal = (role) => h(ActivityPhotosModal, { tripId: 'trip-a', itemId: 'item-a', activityTitle: 'Dạo biển', role, onClose() {} });

test('file validation matches server MIME and size constraints, including empty and 10 MiB boundary', () => {
  assert.equal(rules.validatePhotoFile({ type: 'image/jpeg', size: rules.MAX_PHOTO_BYTES }), null);
  assert.equal(rules.validatePhotoFile({ type: 'image/png', size: 20 }), null);
  assert.equal(rules.validatePhotoFile({ type: 'image/webp', size: 20 }), null);
  assert.match(rules.validatePhotoFile({ type: 'image/png', size: rules.MAX_PHOTO_BYTES + 1 }), /10 MB/);
  assert.match(rules.validatePhotoFile({ type: 'image/gif', size: 20 }), /JPEG, PNG hoặc WebP/);
  assert.ok(rules.validatePhotoFile({ type: 'image/heic', size: 20 }));
  assert.ok(rules.validatePhotoFile({ type: 'image/jpeg', size: 0 }));
  assert.ok(rules.validatePhotoFile(null));
});

test('permissions match backend: organizer/member upload, organizer/owner delete including viewer owner', () => {
  assert.equal(rules.canUploadPhoto('ORGANIZER'), true);
  assert.equal(rules.canUploadPhoto('MEMBER'), true);
  assert.equal(rules.canUploadPhoto('VIEWER'), false);
  assert.equal(rules.canUploadPhoto(undefined), false);
  assert.equal(rules.canDeletePhoto('ORGANIZER', 'other-user', photo), true);
  assert.equal(rules.canDeletePhoto('MEMBER', 'user-a', photo), true);
  assert.equal(rules.canDeletePhoto('MEMBER', 'other-user', photo), false);
  assert.equal(rules.canDeletePhoto('VIEWER', 'user-a', photo), true);
  assert.equal(rules.canDeletePhoto('VIEWER', 'other-user', photo), false);
  assert.equal(rules.canDeletePhoto(undefined, 'user-a', photo), false);
});

test('signed URLs reject executable schemes, embedded credentials and malformed URLs', () => {
  assert.equal(rules.safePhotoUrl('javascript:alert(1)'), undefined);
  assert.equal(rules.safePhotoUrl('data:image/svg+xml,hello'), undefined);
  assert.equal(rules.safePhotoUrl('https://user:password@example.com/image'), undefined);
  assert.equal(rules.safePhotoUrl('not-a-url'), undefined);
  assert.equal(rules.safePhotoUrl(photo.downloadUrl), photo.downloadUrl);
});

test('valid links are reused between polls and renewed before expiry; removed photos never survive a refresh', () => {
  const next = { ...photo, caption: 'Chú thích mới', downloadUrl: photo.downloadUrl + '&fresh=1', downloadUrlExpiresAt: '2026-12-05T10:10:00Z' };
  const merged = rules.mergePhotoLinks([photo], [next], now);
  assert.equal(merged[0].downloadUrl, photo.downloadUrl);
  assert.equal(merged[0].caption, 'Chú thích mới');
  assert.equal(rules.mergePhotoLinks([photo], [next], now + 270_000)[0].downloadUrl, next.downloadUrl);
  assert.deepEqual(rules.mergePhotoLinks([photo], [], now), []);
  assert.equal(rules.mergePhotoLinks([photo], [{ ...next, tripId: 'other-trip' }], now)[0].downloadUrl, next.downloadUrl);
});

test('expiry and refetch interval handle invalid dates, empty albums and near-expiry links without a busy loop', () => {
  assert.equal(rules.photoLinkExpiresSoon(photo, now), false);
  assert.equal(rules.photoLinkExpiresSoon(photo, now + 300_000), true);
  assert.equal(rules.photoLinkExpiresSoon({ ...photo, downloadUrlExpiresAt: 'invalid' }, now), true);
  assert.equal(rules.albumRefetchInterval([], now), 30_000);
  assert.equal(rules.albumRefetchInterval([photo], now), 30_000);
  assert.equal(rules.albumRefetchInterval([photo], now + 300_000), 5000);
});

test('album cache is isolated by trip, item and account', () => {
  assert.notDeepEqual(albumKey, photoKeys.album('trip-b', 'item-a', 'user-a'));
  assert.notDeepEqual(albumKey, photoKeys.album('trip-a', 'item-b', 'user-a'));
  assert.notDeepEqual(albumKey, photoKeys.album('trip-a', 'item-a', 'user-b'));
});

test('upload uses multipart file/caption, a longer timeout, progress and cancellation; list/delete consume raw DTO/204', async () => {
  const calls = [];
  const old = axiosClient.defaults.adapter;
  const signal = new AbortController().signal;
  let progress;
  axiosClient.defaults.adapter = async (config) => { calls.push(config); return reply(config, config.method === 'post' ? photo : config.method === 'delete' ? undefined : [photo], config.method === 'post' ? 201 : config.method === 'delete' ? 204 : 200); };
  try {
    assert.equal((await photoApi.list('trip-a', 'item-a', signal))[0].id, photo.id);
    const file = new File([new Uint8Array([1, 2, 3])], 'trip.jpg', { type: 'image/jpeg' });
    const result = await photoApi.upload('trip-a', 'item-a', { file, caption: '  Kỷ niệm  ', signal, onProgress(value) { progress = value; } });
    assert.equal(result.id, photo.id);
    const config = calls[1];
    assert.equal(config.url, '/trips/trip-a/itinerary/items/item-a/photos');
    assert.ok(config.data instanceof FormData);
    assert.equal(config.data.get('file').name, 'trip.jpg');
    assert.equal(config.data.get('caption'), 'Kỷ niệm');
    assert.notEqual(config.headers.getContentType(), 'application/json');
    assert.equal(config.timeout, 120_000);
    assert.equal(config.signal, signal);
    config.onUploadProgress({ loaded: 5, total: 10 }); assert.equal(progress, 50);
    config.onUploadProgress({ loaded: 12, total: 10 }); assert.equal(progress, 100);
    config.onUploadProgress({ loaded: 5 }); assert.equal(progress, null);
    assert.equal(calls[0].signal, signal);
    await photoApi.remove('trip-a', 'item-a', photo.id);
    assert.equal(calls[2].method, 'delete');
    assert.equal(calls[2].url, '/trips/trip-a/itinerary/items/item-a/photos/photo-a');
  } finally { axiosClient.defaults.adapter = old; }
});

test('cancelled uploads do not enter the transport or retry', async () => {
  const old = axiosClient.defaults.adapter;
  let calls = 0;
  axiosClient.defaults.adapter = async () => { calls++; throw new Error('unexpected'); };
  const controller = new AbortController(); controller.abort();
  try {
    await assert.rejects(photoApi.upload('trip-a', 'item-a', { file: new File(['x'], 'a.png', { type: 'image/png' }), caption: '', signal: controller.signal }), (error) => axios.isCancel(error));
    assert.equal(calls, 0);
  } finally { axiosClient.defaults.adapter = old; }
});

test('asset fetch uses the signed URL without ViGo credentials and returns a Blob', async () => {
  const old = globalThis.fetch;
  let observed;
  globalThis.fetch = async (url, options) => { observed = { url, options }; return new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/jpeg' } }); };
  try {
    const blob = await fetchPhotoFile(photo);
    assert.equal(blob.size, 3);
    assert.equal(observed.url, photo.downloadUrl);
    assert.equal(observed.options.credentials, 'omit');
    assert.equal(observed.options.headers, undefined);
    assert.equal(observed.options.referrerPolicy, 'no-referrer');
  } finally { globalThis.fetch = old; }
});

test('asset fetch rejects expired HTTP responses, invalid content and unsafe URLs', async () => {
  const old = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response('expired', { status: 401 });
    await assert.rejects(fetchPhotoFile(photo), /hết hạn/);
    globalThis.fetch = async () => new Response('<html>not an image</html>', { headers: { 'Content-Type': 'text/html' } });
    await assert.rejects(fetchPhotoFile(photo), /hợp lệ/);
    await assert.rejects(fetchPhotoFile({ ...photo, downloadUrl: 'javascript:alert(1)' }), /không hợp lệ/);
  } finally { globalThis.fetch = old; }
});

test('backend failures are distinct from an empty album and an uncertain network upload', () => {
  const failure = (status, data) => new axios.AxiosError('failure', undefined, undefined, undefined, { status, data });
  assert.match(rules.photoErrorMessage(failure(503, { message: 'Album ảnh hiện chưa được bật trên máy chủ.' })), /chưa được bật/);
  assert.match(rules.photoErrorMessage(failure(413, {})), /10 MB/);
  assert.match(rules.photoErrorMessage(failure(403, {})), /quyền/);
  assert.match(rules.photoErrorMessage(new axios.AxiosError('Network Error')), /kiểm tra trước khi thử lại/);
});

test('member empty album has a real upload form; viewer has neither upload controls nor fake photos', () => {
  const configure = (client) => client.setQueryData(albumKey, []);
  const member = render(modal('MEMBER'), configure);
  assert.match(member, /Chưa có ảnh cho hoạt động này/);
  assert.match(member, /Tải ảnh lên/);
  assert.match(member, /image\/jpeg,image\/png,image\/webp/);
  assert.match(member, /maxLength="500"/);
  const viewer = render(modal('VIEWER'), configure);
  assert.match(viewer, /Chưa có ảnh/);
  assert.doesNotMatch(viewer, /type="file"|Tải ảnh lên|<img/);
});

test('a 503 album configuration error never appears as an empty successful album', () => {
  const markup = render(modal('MEMBER'), (client) => client.getQueryCache().build(client, { queryKey: albumKey }).setState({ status: 'error', fetchStatus: 'idle', error: new axios.AxiosError('unconfigured', undefined, undefined, undefined, { status: 503, data: { message: 'Cloudinary chưa được cấu hình đầy đủ.' } }) }));
  assert.match(markup, /Cloudinary chưa được cấu hình/);
  assert.doesNotMatch(markup, /Chưa có ảnh cho hoạt động này/);
  assert.match(markup, /<fieldset disabled/);
});

test('a revoked membership hides cached private image URLs instead of keeping the old gallery visible', () => {
  const markup = render(modal('MEMBER'), (client) => {
    client.setQueryData(albumKey, [photo]);
    client.getQueryCache().find({ queryKey: albumKey }).setState({ status: 'error', fetchStatus: 'idle', error: new axios.AxiosError('forbidden', undefined, undefined, undefined, { status: 403, data: {} }) });
  });
  assert.match(markup, /quyền/);
  assert.doesNotMatch(markup, /<img|signature=test-only|Xem ảnh 1/);
});

test('grid presents captions and owner-only deletion; organizer can remove other uploads', () => {
  const props = { photos: [photo], now, userId: 'user-a', role: 'MEMBER', imageEpoch: 0, onView() {}, onDelete() {} };
  const own = render(h(PhotoGrid, props));
  assert.match(own, /Khoảnh khắc bên biển/);
  assert.match(own, /Xem ảnh 1/);
  assert.match(own, /Xóa ảnh 1/);
  const foreign = { ...photo, uploaderUserId: 'other-user' };
  assert.doesNotMatch(render(h(PhotoGrid, { ...props, photos: [foreign] })), /Xóa ảnh/);
  assert.match(render(h(PhotoGrid, { ...props, photos: [foreign], role: 'ORGANIZER' })), /Xóa ảnh 1/);
  assert.match(render(h(PhotoGrid, { ...props, role: 'VIEWER' })), /Xóa ảnh 1/);
});

test('expired images render a refresh state and never request an already-expired source URL', () => {
  const markup = render(h(PhotoImage, { photo, now: now + 400_000, alt: 'Kỷ niệm' }));
  assert.match(markup, /Liên kết ảnh đã hết hạn/);
  assert.doesNotMatch(markup, /<img/);
  const download = render(h(PhotoDownload, { photo, now: now + 400_000, onRefresh() {} }));
  assert.match(download, /Làm mới liên kết tải/);
  assert.doesNotMatch(download, /href=/);
});

test('viewer has keyboard-focusable image navigation, caption, actual metadata and a download action', () => {
  const markup = render(h(PhotoViewer, { photos: [photo, { ...photo, id: 'photo-b' }], selectedId: photo.id, activityTitle: 'Dạo biển', now, canDelete: false, onSelect() {}, onBack() {}, onDelete() {}, onRefresh() {}, author: 'Bạn', imageEpoch: 0 }));
  assert.match(markup, /aria-label="Trình xem ảnh"/);
  assert.match(markup, /Ảnh trước/);
  assert.match(markup, /Ảnh tiếp theo/);
  assert.match(markup, /800 × 600/);
  assert.match(markup, /Khoảnh khắc bên biển/);
  assert.match(markup, /Tải xuống/);
  assert.doesNotMatch(markup, /Xóa ảnh/);
});

test('deletion always has an explicit confirmation and cancellation', () => {
  const markup = render(h(PhotoDeleteConfirmation, { photo, pending: false, onConfirm() {}, onCancel() {} }));
  assert.match(markup, /Xóa ảnh này khỏi album/);
  assert.match(markup, /Giữ lại ảnh/);
  assert.match(markup, /Khoảnh khắc bên biển/);
});

test('photo entry is present for viewer activities without a place in both timeline view modes', () => {
  const props = { day: { id: 'day-a', date: '2026-12-05', dayNumber: 1, label: 'Ngày 1', items: [{ id: 'item-a', title: 'Ăn sáng', order: 1, startTime: '08:00', endTime: '09:00' }] }, dayIndex: 0, isCollapsed: false, currentUserRole: 'VIEWER', onToggleCollapse() {}, onDeleteItem() {}, onOpenAddItem() {}, onOpenPhotos() {} };
  for (const viewMode of ['photo', 'list']) {
    const markup = render(h(TimelineDaySection, { ...props, viewMode }));
    assert.match(markup, /Xem album ảnh của Ăn sáng/);
    assert.doesNotMatch(markup, /Tải ảnh lên/);
  }
});
