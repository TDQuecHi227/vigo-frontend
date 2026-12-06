import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import axios from 'axios';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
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
const { axiosClient } = await load('lib/axiosClient.ts');
const { activityLogApi } = await load('features/activity-log/api/activityLogApi.ts');
const { activityLogKeys: keys, useActivityLogSync } = await load('features/activity-log/hooks/useActivityLogs.ts');
const presentation = await load('features/activity-log/utils/activityLogPresentation.ts');
const { ActivityLogFeed } = await load('features/activity-log/components/ActivityLogFeed.tsx');
const { ActivityLogTimeline } = await load('features/activity-log/components/ActivityLogTimeline.tsx');
const { default: ActivityLogModal } = await load('features/activity-log/components/ActivityLogModal.tsx');
const { TripPlannerHeader } = await load('features/trip-planner/components/TripPlannerHeader.tsx');
const { useAuthStore } = await load('features/auth/stores/authStore.ts');

const log = { id: 'log-a', actorId: 'user-a', tripId: 'trip-a', action: 'ITEM_CREATED', entityType: 'ITINERARY_UPDATED', entityId: 'item-a', description: 'Thành viên đã cập nhật lịch trình.', createdAt: '2026-12-06T10:00:00Z' };
const pageOf = (logs = [log], number = 0, total = logs.length) => ({ content: logs, page: { number, size: 20, totalElements: total, totalPages: Math.ceil(total / 20) } });
const response = (config, data, status = 200) => ({ config, data, status, statusText: String(status), headers: {} });
const apiError = (status) => new axios.AxiosError('test failure', 'ERR_BAD_RESPONSE', undefined, undefined, response({}, {}, status));
function render(element, configure = () => {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false, gcTime: 0 } } });
  configure(client);
  try { return renderToStaticMarkup(h(QueryClientProvider, { client }, h(MemoryRouter, null, element))); }
  finally { client.clear(); }
}
const feed = (page = 0) => h(ActivityLogFeed, { tripId: 'trip-a', page, onPageChange() {}, members: [] });

test('activity log API uses trip scope, encoded IDs, raw PagedModel, pagination, bearer and cancellation', async () => {
  const old = axiosClient.defaults.adapter;
  const calls = [];
  axiosClient.defaults.adapter = async (config) => { calls.push(config); return response(config, pageOf()); };
  const signal = new AbortController().signal;
  try {
    assert.deepEqual(await activityLogApi.list('trip/id?x', 2, signal), pageOf());
    assert.equal(calls[0].url, '/trips/trip%2Fid%3Fx/activity-logs');
    assert.equal(calls[0].method, 'get');
    assert.deepEqual(calls[0].params, { page: 2, size: 20 });
    assert.equal(calls[0].headers.Authorization, 'Bearer qa-access-token');
    assert.equal(calls[0].signal, signal);
    const controller = new AbortController(); controller.abort();
    await assert.rejects(activityLogApi.list('trip-a', 0, controller.signal), (error) => axios.isCancel(error));
    assert.equal(calls.length, 1);
  } finally { axiosClient.defaults.adapter = old; }
});

test('query keys isolate each account, trip and page', () => {
  const a = keys.page('user-a', 'trip-a', 0);
  assert.notDeepEqual(a, keys.page('user-b', 'trip-a', 0));
  assert.notDeepEqual(a, keys.page('user-a', 'trip-b', 0));
  assert.notDeepEqual(a, keys.page('user-a', 'trip-a', 1));
});

test('log actions distinguish edits, comment operations and finance events with safe future fallbacks', () => {
  assert.equal(presentation.activityLogTitle(log), 'Thêm hoạt động');
  assert.equal(presentation.activityLogTitle({ ...log, action: 'CREATED', entityType: 'COMMENT_CREATED' }), 'Thêm bình luận');
  assert.equal(presentation.activityLogTitle({ ...log, action: 'UPDATED', entityType: 'COMMENT_UPDATED' }), 'Sửa bình luận');
  assert.equal(presentation.activityLogTitle({ ...log, action: 'DELETED', entityType: 'COMMENT_DELETED' }), 'Xóa bình luận');
  assert.equal(presentation.activityLogTitle({ ...log, action: 'EXPENSE_CREATED' }), 'Thêm chi phí');
  assert.equal(presentation.activityLogTitle({ ...log, action: 'SETTLEMENT_CONFIRMED' }), 'Xác nhận chuyển khoản');
  assert.equal(presentation.activityLogTitle({ ...log, action: 'constructor' }), 'Cập nhật chuyến đi');
  assert.equal(presentation.activityLogCategory({ ...log, entityType: 'FUTURE_EVENT' }).key, 'other');
  assert.equal(presentation.activityLogCategory({ ...log, entityType: 'FINANCE_UPDATED' }).key, 'finance');
});

test('actor names use current membership without inventing an author, system action or exposed internal ID', () => {
  const members = [{ userId: 'user-b', displayName: '  Minh An  ' }];
  assert.equal(presentation.activityLogActor('user-a', 'user-a', members), 'Bạn');
  assert.equal(presentation.activityLogActor('user-b', 'user-a', members), 'Minh An');
  assert.equal(presentation.activityLogActor('former-member-id', 'user-a', members), 'Thành viên');
  assert.equal(presentation.activityLogActor(null, 'user-a', members), 'Không rõ người thực hiện');
});

test('timeline groups by local calendar date and preserves backend order, with a safe invalid-date group', () => {
  const d1 = new Date(2026, 11, 6, 0, 1).toISOString();
  const d2 = new Date(2026, 11, 5, 23, 59).toISOString();
  const logs = [{ ...log, createdAt: d1 }, { ...log, id: 'log-b', createdAt: d1 }, { ...log, id: 'log-c', createdAt: d2 }, { ...log, id: 'bad-date', createdAt: 'invalid' }];
  const groups = presentation.groupActivityLogs(logs);
  assert.equal(groups.length, 3);
  assert.deepEqual(groups[0].logs.map((item) => item.id), ['log-a', 'log-b']);
  assert.equal(groups[1].key, '2026-12-5');
  assert.equal(groups[2].label, 'Chưa rõ ngày');
  assert.equal(presentation.activityLogTime('invalid'), 'Chưa rõ thời gian');
  assert.equal(logs[0].createdAt, d1);
});

test('loading is distinct from an empty successful log page', () => {
  const html = render(feed());
  assert.match(html, /Đang tải lịch sử thay đổi/);
  assert.doesNotMatch(html, /Chưa có thay đổi nào được ghi lại|0 thay đổi được ghi lại/);
});

test('empty log page contains no fabricated timeline items', () => {
  const html = render(feed(), (client) => client.setQueryData(keys.page('user-a', 'trip-a', 0), pageOf([])));
  assert.match(html, /Chưa có thay đổi nào được ghi lại/);
  assert.match(html, /0 thay đổi được ghi lại/);
  assert.doesNotMatch(html, /<article|Phân trang nhật ký/);
});

test('timeline displays real description, actor and action, escapes content and has no unsupported entity links', () => {
  const html = render(h(ActivityLogTimeline, { logs: [{ ...log, description: '<script>private text</script>' }], userId: 'user-a', members: [] }));
  assert.match(html, /Thêm hoạt động/);
  assert.match(html, /Bạn/);
  assert.match(html, /&lt;script&gt;private text&lt;\/script&gt;/);
  assert.match(html, /<time dateTime=/);
  assert.doesNotMatch(html, /<script>|item-a|href=/);
});

test('backend pagination metadata drives totals and next/previous boundaries', () => {
  const html = render(feed(1), (client) => client.setQueryData(keys.page('user-a', 'trip-a', 1), pageOf([log], 1, 45)));
  assert.match(html, /45 thay đổi được ghi lại/);
  assert.match(html, /Trang 2 \/ 3/);
  const last = render(feed(2), (client) => client.setQueryData(keys.page('user-a', 'trip-a', 2), pageOf([log], 2, 45)));
  const nextButton = [...last.matchAll(/<button\b[^>]*>.*?<\/button>/gs)].map((match) => match[0]).find((button) => button.includes('Trang sau'));
  assert.match(nextButton, /disabled=""/);
});

test('an out-of-range page offers recovery without a misleading page total', () => {
  const html = render(feed(3), (client) => client.setQueryData(keys.page('user-a', 'trip-a', 3), pageOf([], 3, 0)));
  assert.match(html, /Trang này không còn nhật ký/);
  assert.match(html, /Về trang đầu/);
  assert.doesNotMatch(html, /Trang 4 \/ 0/);
});

test('revoked access hides all cached log content and shows retry instead of an empty timeline', () => {
  const html = render(feed(), (client) => {
    client.setQueryData(keys.page('user-a', 'trip-a', 0), pageOf([{ ...log, description: 'PRIVATE-CACHED-LOG' }]));
    client.getQueryCache().find({ queryKey: keys.page('user-a', 'trip-a', 0) }).setState({ status: 'error', error: apiError(403) });
  });
  assert.match(html, /không còn quyền/);
  assert.match(html, /role="alert"/);
  assert.match(html, /Thử lại/);
  assert.doesNotMatch(html, /PRIVATE-CACHED-LOG|<article|Chưa có thay đổi nào được ghi lại/);
});

test('network, missing API, rate limits and backend errors have actionable messages', () => {
  assert.match(presentation.activityLogErrorMessage(new axios.AxiosError('Network Error')), /kiểm tra mạng/);
  assert.match(presentation.activityLogErrorMessage(apiError(401)), /đăng nhập lại/);
  assert.match(presentation.activityLogErrorMessage(apiError(404)), /chưa hỗ trợ nhật ký/);
  assert.match(presentation.activityLogErrorMessage(apiError(429)), /quá nhiều yêu cầu/);
  assert.match(presentation.activityLogErrorMessage(apiError(503)), /máy chủ/);
});

test('read-only viewer has the activity log entry and dialog uses the real trip name', () => {
  const html = render(h(TripPlannerHeader, { tripId: 'trip-a', tripName: 'Đà Nẵng cùng nhóm', currentUserRole: 'VIEWER', viewMode: 'list', onViewModeChange() {} }));
  assert.match(html, /Xem nhật ký chuyến đi/);
  assert.match(html, /aria-haspopup="dialog"/);
  const modal = render(h(ActivityLogModal, { tripId: 'trip-a', tripName: 'Đà Nẵng cùng nhóm', members: [], onClose() {} }), (client) => client.setQueryData(keys.page('user-a', 'trip-a', 0), pageOf()));
  assert.match(modal, /<dialog/);
  assert.match(modal, /Nhật ký chuyến đi/);
  assert.match(modal, /Đà Nẵng cùng nhóm/);
  assert.match(modal, /Đóng cửa sổ/);
});

function captureSync(client) {
  let sync;
  function Harness() { sync = useActivityLogSync('trip-a'); return null; }
  renderToStaticMarkup(h(QueryClientProvider, { client }, h(Harness)));
  return sync;
}

test('SSE bursts invalidate only the matching account/trip after coalescing and never fabricate log rows', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const current = keys.page('user-a', 'trip-a', 0);
  const older = keys.page('user-a', 'trip-a', 1);
  const otherTrip = keys.page('user-a', 'trip-b', 0);
  const otherUser = keys.page('user-b', 'trip-a', 0);
  for (const key of [current, older, otherTrip, otherUser]) client.setQueryData(key, pageOf());
  const cached = client.getQueryData(current);
  const original = client.invalidateQueries.bind(client);
  let invalidations = 0;
  client.invalidateQueries = (options) => { invalidations++; return original(options); };
  try {
    const sync = captureSync(client);
    sync({ tripId: 'trip-b', type: 'ITINERARY_UPDATED' });
    t.mock.timers.tick(1000);
    assert.equal(invalidations, 0);
    for (let i = 0; i < 4; i++) sync({ tripId: 'trip-a', type: 'COMMENT_CREATED' });
    t.mock.timers.tick(499);
    assert.equal(invalidations, 0);
    t.mock.timers.tick(1);
    assert.equal(invalidations, 1);
    assert.equal(client.getQueryState(current).isInvalidated, true);
    assert.equal(client.getQueryState(older).isInvalidated, true);
    assert.equal(client.getQueryState(otherTrip).isInvalidated, false);
    assert.equal(client.getQueryState(otherUser).isInvalidated, false);
    assert.equal(client.getQueryData(current), cached);
  } finally { client.clear(); t.mock.timers.reset(); }
});

test('a delayed SSE refresh is discarded after switching accounts', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const client = new QueryClient();
  const original = useAuthStore.getState();
  let invalidations = 0;
  client.invalidateQueries = async () => { invalidations++; };
  try {
    const sync = captureSync(client);
    sync({ tripId: 'trip-a', type: 'FINANCE_UPDATED' });
    useAuthStore.setState({ user: { id: 'user-b' }, isAuthenticated: true });
    t.mock.timers.tick(500);
    assert.equal(invalidations, 0);
  } finally { useAuthStore.setState(original, true); client.clear(); t.mock.timers.reset(); }
});
