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
const { notificationApi } = await load('features/notifications/api/notificationApi.ts');
const presentation = await load('features/notifications/utils/notificationPresentation.ts');
const { notificationKeys: keys, replaceReadNotification } = await load('features/notifications/hooks/useNotifications.ts');
const { NotificationBell } = await load('features/notifications/components/NotificationBell.tsx');
const { NotificationInbox } = await load('features/notifications/components/NotificationInbox.tsx');
const { NotificationRow } = await load('features/notifications/components/NotificationRow.tsx');

const notification = {
  id: 'notification-a', tripId: 'trip-a', eventId: 'event-a', type: 'COMMENT_ADDED',
  message: 'Có bình luận mới trong chuyến đi.', read: false,
  entityType: 'COMMENT_CREATED', entityId: 'comment-a', createdAt: '2026-12-06T10:00:00Z',
};
const pageOf = (items = [notification], number = 0, total = items.length) => ({ content: items, page: { number, size: 20, totalElements: total, totalPages: Math.ceil(total / 20) } });
const response = (config, data, status = 200) => ({ config, data, status, statusText: String(status), headers: {} });
const apiError = (status) => new axios.AxiosError('test failure', 'ERR_BAD_RESPONSE', undefined, undefined, response({}, {}, status));
function render(element, configure = () => {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false, gcTime: 0 } } });
  configure(client);
  try { return renderToStaticMarkup(h(QueryClientProvider, { client }, h(MemoryRouter, { initialEntries: ['/notifications'] }, element))); }
  finally { client.clear(); }
}
const inbox = (page = 0) => h(NotificationInbox, { page, onPageChange() {} });
const row = (overrides = {}) => h(NotificationRow, { notification: { ...notification, ...overrides }, busy: false, marking: false, onMarkRead() {} });

test('notification API matches raw PagedModel, unread count and PATCH response contracts with bearer auth', async () => {
  const old = axiosClient.defaults.adapter;
  const calls = [];
  axiosClient.defaults.adapter = async (config) => {
    calls.push(config);
    return response(config, config.url.endsWith('/unread-count') ? { count: 7 } : config.url.endsWith('/read-all') ? { updatedCount: 7 } : config.method === 'patch' ? { ...notification, read: true } : pageOf());
  };
  const signal = new AbortController().signal;
  try {
    assert.deepEqual(await notificationApi.list(2, signal), pageOf());
    assert.deepEqual(calls[0].params, { page: 2, size: 20 });
    assert.equal(calls[0].signal, signal);
    assert.equal(calls[0].headers.Authorization, 'Bearer qa-access-token');
    assert.deepEqual(await notificationApi.unreadCount(signal), { count: 7 });
    assert.equal(calls[1].signal, signal);
    assert.equal((await notificationApi.markRead('photo/id?x')).read, true);
    assert.equal(calls[2].url, '/notifications/photo%2Fid%3Fx/read');
    assert.equal(calls[2].method, 'patch');
    assert.deepEqual(await notificationApi.markAllRead(), { updatedCount: 7 });
    assert.equal(calls[3].method, 'patch');
    assert.equal(calls[3].url, '/notifications/read-all');
  } finally { axiosClient.defaults.adapter = old; }
});

test('aborted list and count requests never reach the API transport', async () => {
  const old = axiosClient.defaults.adapter;
  let calls = 0;
  axiosClient.defaults.adapter = async () => { calls++; throw new Error('unexpected'); };
  const controller = new AbortController(); controller.abort();
  try {
    await assert.rejects(notificationApi.list(0, controller.signal), (error) => axios.isCancel(error));
    await assert.rejects(notificationApi.unreadCount(controller.signal), (error) => axios.isCancel(error));
    assert.equal(calls, 0);
  } finally { axiosClient.defaults.adapter = old; }
});

test('caches separate accounts, pages and unread-count requests', () => {
  assert.notDeepEqual(keys.list('user-a', 0), keys.list('user-b', 0));
  assert.notDeepEqual(keys.list('user-a', 0), keys.list('user-a', 1));
  assert.notDeepEqual(keys.list('user-a', 0), keys.unread('user-a'));
  const client = new QueryClient();
  client.setQueryData(keys.list('user-a', 0), pageOf());
  assert.equal(client.getQueryData(keys.list('user-b', 0)), undefined);
  client.clear();
});

test('a read response updates only that item, preserving new arrivals, pagination and input data', () => {
  const arrival = { ...notification, id: 'new-arrival' };
  const original = pageOf([arrival, notification], 1, 30);
  const updated = replaceReadNotification(original, { ...notification, read: true });
  assert.equal(updated.content[0].read, false);
  assert.equal(updated.content[1].read, true);
  assert.equal(original.content[1].read, false);
  assert.deepEqual(updated.page, original.page);
  assert.deepEqual(replaceReadNotification(pageOf([]), { ...notification, read: true }).content, []);
  assert.equal(replaceReadNotification(undefined, notification), undefined);
});

test('notification targets use only supported trip routes, including future types and no-trip reports', () => {
  assert.equal(presentation.notificationTripLink(notification), '/trips/trip-a');
  assert.equal(presentation.notificationTripLink({ ...notification, tripId: null, type: 'REPORT_UPDATED' }), undefined);
  assert.equal(presentation.notificationTripLink({ ...notification, tripId: '//evil.test/?x' }), '/trips/%2F%2Fevil.test%2F%3Fx');
  assert.equal(presentation.notificationLabel('FUTURE_EVENT'), 'Thông báo');
  assert.equal(presentation.notificationLabel('constructor'), 'Thông báo');
  assert.equal(presentation.notificationTime('invalid'), 'Chưa rõ thời gian');
});

test('bell uses the server count, caps badge at 99+, and links to the active inbox', () => {
  const html = render(h(NotificationBell), (client) => client.setQueryData(keys.unread('user-a'), { count: 125 }));
  assert.match(html, /href="\/notifications"/);
  assert.match(html, /125 chưa đọc/);
  assert.match(html, /99\+/);
  assert.match(html, /aria-current="page"/);
  const zero = render(h(NotificationBell), (client) => client.setQueryData(keys.unread('user-a'), { count: 0 }));
  assert.match(zero, /không có thông báo chưa đọc/);
  assert.doesNotMatch(zero, /bg-soft-coral/);
});

test('unread count errors hide a stale badge and never claim zero unread', () => {
  const html = render(h(NotificationBell), (client) => {
    client.setQueryData(keys.unread('user-a'), { count: 8 });
    client.getQueryCache().find({ queryKey: keys.unread('user-a') }).setState({ status: 'error', error: apiError(503) });
  });
  assert.match(html, /chưa tải được số chưa đọc/);
  assert.doesNotMatch(html, /8 chưa đọc|không có thông báo chưa đọc|bg-soft-coral/);
});

test('inbox pending state is distinct from an empty inbox', () => {
  const html = render(inbox());
  assert.match(html, /Đang tải thông báo/);
  assert.doesNotMatch(html, /Chưa có thông báo nào|Bạn đã đọc hết/);
});

test('empty real inbox displays no sample notifications and disables read-all', () => {
  const html = render(inbox(), (client) => {
    client.setQueryData(keys.list('user-a', 0), pageOf([]));
    client.setQueryData(keys.unread('user-a'), { count: 0 });
  });
  assert.match(html, /Chưa có thông báo nào/);
  assert.match(html, /Bạn đã đọc hết thông báo hiện tại/);
  assert.match(html, /disabled=""[^>]*>.*?Đọc tất cả/s);
  assert.doesNotMatch(html, /Danh sách thông báo/);
});

test('inbox totals and global unread count are independent and page controls reflect backend metadata', () => {
  const html = render(inbox(1), (client) => {
    client.setQueryData(keys.list('user-a', 1), pageOf([{ ...notification, read: true }], 1, 45));
    client.setQueryData(keys.unread('user-a'), { count: 32 });
  });
  assert.match(html, /Bạn có 32 thông báo chưa đọc/);
  assert.match(html, /45 thông báo/);
  assert.match(html, /Trang 2 \/ 3/);
  assert.match(html, /Phân trang thông báo/);
  assert.match(html, /Đã đọc/);
});

test('permission failures hide cached notification messages rather than displaying stale private content', () => {
  const html = render(inbox(), (client) => {
    client.setQueryData(keys.list('user-a', 0), pageOf([{ ...notification, message: 'PRIVATE-CACHED-MESSAGE' }]));
    client.getQueryCache().find({ queryKey: keys.list('user-a', 0) }).setState({ status: 'error', error: apiError(403) });
  });
  assert.match(html, /role="alert"/);
  assert.match(html, /không có quyền/);
  assert.doesNotMatch(html, /PRIVATE-CACHED-MESSAGE|Chưa có thông báo nào|href="\/trips/);
});

test('page beyond current result set has recovery to the first page', () => {
  const html = render(inbox(3), (client) => client.setQueryData(keys.list('user-a', 3), pageOf([], 3, 0)));
  assert.match(html, /Trang này không còn thông báo/);
  assert.match(html, /Về trang đầu/);
  assert.match(html, /Trang trước/);
  assert.doesNotMatch(html, /Trang 4 \/ 0/);
});

test('read and unread rows show appropriate actions, escaped messages and no invented entity routes', () => {
  const unread = render(row({ message: '<script>alert(1)</script>' }));
  assert.match(unread, /Chưa đọc/);
  assert.match(unread, /Đánh dấu đã đọc/);
  assert.match(unread, /&lt;script&gt;/);
  assert.doesNotMatch(unread, /<script>|\/comments\/|comment-a/);
  const read = render(row({ read: true }));
  assert.match(read, /Đã đọc/);
  assert.doesNotMatch(read, /Đánh dấu đã đọc|Chưa đọc/);
  const report = render(row({ tripId: null, type: 'REPORT_UPDATED' }));
  assert.match(report, /Kết quả báo cáo/);
  assert.doesNotMatch(report, /Mở chuyến đi/);
  assert.match(render(row({ type: 'constructor' })), /Thông báo/);
});

test('network, permission, missing endpoint and backend errors do not masquerade as empty results', () => {
  assert.match(presentation.notificationErrorMessage(new axios.AxiosError('Network Error')), /kiểm tra mạng/);
  assert.match(presentation.notificationErrorMessage(apiError(403)), /không có quyền/);
  assert.match(presentation.notificationErrorMessage(apiError(404)), /chưa hỗ trợ/);
  assert.match(presentation.notificationErrorMessage(apiError(429)), /quá nhiều yêu cầu/);
  assert.match(presentation.notificationErrorMessage(apiError(503)), /máy chủ/);
});

