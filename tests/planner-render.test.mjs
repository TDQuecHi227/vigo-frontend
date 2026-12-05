import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const user = { id: 'user-a', displayName: 'Người thử nghiệm', email: 'qa@example.invalid' };
const storage = new Map([['vigo_user_info', JSON.stringify(user)], ['vigo_access_token', 'test-access']]);
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) };
globalThis.window = new EventTarget();
const server = await createServer({ configFile: false, envDir: false, plugins: [react()], optimizeDeps: { noDiscovery: true, include: [] }, resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
after(() => server.close());
const { default: TripPlannerPage } = await server.ssrLoadModule('/src/features/trip-planner/pages/TripPlannerPage.tsx');
const { default: TripInvitationPage } = await server.ssrLoadModule('/src/features/trip/pages/TripInvitationPage.tsx');
const { CommentThread } = await server.ssrLoadModule('/src/features/interaction/components/CommentThread.tsx');
const { TRIP_KEYS } = await server.ssrLoadModule('/src/features/trip/hooks/useTrips.ts');
const { itineraryKey } = await server.ssrLoadModule('/src/features/trip-planner/hooks/useItinerary.ts');
const { interactionKeys } = await server.ssrLoadModule('/src/features/interaction/api/interactionKeys.ts');
const trip = { id: 'trip-a', name: 'Đà Nẵng cùng bạn bè', destination: 'Đà Nẵng', startDate: '2026-11-16T17:00:00Z', endDate: '2026-11-18T16:59:59Z', estimatedBudget: 2000000, collaborationVersion: 3 };
const item = { id: 'item-a', title: 'Dạo phố buổi sáng', order: 0, startTime: '08:00', endTime: '09:00', note: 'Mang theo nước', version: 1 };
const member = (role = 'MEMBER') => ({ id: 'membership-a', userId: user.id, tripId: trip.id, role, joinedAt: trip.startDate });
function render(component, role = 'MEMBER', configure = () => {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(TRIP_KEYS.detail(trip.id), trip);
  client.setQueryData(TRIP_KEYS.members(trip.id), [member(role)]);
  client.setQueryData(itineraryKey(trip.id), { tripId: trip.id, timeZone: 'Asia/Ho_Chi_Minh', days: [{ id: 'day-a', dayNumber: 1, date: '2026-11-17', items: [item] }] });
  client.setQueryData(interactionKeys.votes(trip.id, item.id), []);
  client.setQueryData(interactionKeys.comments(trip.id, item.id, 0), { content: [], page: { totalPages: 0 } });
  configure(client);
  try { return renderToStaticMarkup(h(MemoryRouter, null, h(QueryClientProvider, { client }, component))); }
  finally { client.clear(); }
}

test('planner renders real cached trip and itinerary; members can add and edit activities', () => {
  const markup = render(h(TripPlannerPage, { tripId: trip.id }));
  assert.match(markup, /Đà Nẵng cùng bạn bè/);
  assert.match(markup, /Dạo phố buổi sáng/);
  assert.match(markup, /Thêm hoạt động/);
  assert.match(markup, /Chỉnh sửa/);
  assert.match(markup, /role="tablist"/);
  assert.match(markup, /tabindex="-1"/);
});

test('viewer gets a read-only planner without share, edit, add or comment controls', () => {
  const markup = render(h(TripPlannerPage, { tripId: trip.id }), 'VIEWER');
  assert.match(markup, /Bạn có quyền xem/);
  assert.doesNotMatch(markup, /Thêm hoạt động/);
  assert.doesNotMatch(markup, />Chỉnh sửa</);
  assert.doesNotMatch(markup, /Gửi bình luận/);
  assert.doesNotMatch(markup, /Sửa thông tin chuyến đi/);
  assert.doesNotMatch(markup, />Chia sẻ</);
});

test('organizer can delete another member comment but cannot edit it', () => {
  const markup = render(h(CommentThread, { tripId: trip.id, itemId: item.id, member: member('ORGANIZER') }), 'ORGANIZER', (client) => {
    client.setQueryData(interactionKeys.comments(trip.id, item.id, 0), { content: [{ id: 'comment-other', tripId: trip.id, itemId: item.id, memberId: 'other-membership', authorUserId: 'other-user', displayName: 'Bạn đồng hành', content: 'Hẹn mọi người lúc tám giờ', version: 1, createdAt: trip.startDate, updatedAt: trip.startDate }], page: { totalPages: 1 } });
  });
  assert.match(markup, /Hẹn mọi người lúc tám giờ/);
  assert.match(markup, />Xóa</);
  assert.doesNotMatch(markup, />Chỉnh sửa</);
});

test('invitation landing states unavailable and never claims membership was accepted', () => {
  const markup = render(h(TripInvitationPage));
  assert.match(markup, /bạn chưa được thêm vào chuyến đi/);
  assert.doesNotMatch(markup, /Tham gia thành công|Đã tham gia/);
});

const vote = { id: 'vote-a', tripId: trip.id, itemId: item.id, createdByUserId: user.id, status: 'OPEN', resolutionState: 'PENDING', version: 1, expiresAt: '2026-11-18T12:00:00Z', createdAt: trip.startDate, roundNumber: 1, options: [], totalBallots: 0, nextAction: 'VOTING' };
test('member who created a vote can change its deadline without organizer lifecycle controls', () => {
  const markup = render(h(TripPlannerPage, { tripId: trip.id }), 'MEMBER', (client) => client.setQueryData(interactionKeys.votes(trip.id, item.id), [vote]));
  assert.match(markup, /Sửa thời hạn/);
  assert.doesNotMatch(markup, /Đóng bình chọn|Hủy bình chọn|Chốt địa điểm/);
});

test('organizer can process an expired vote while cancel is restricted by nextAction', () => {
  const markup = render(h(TripPlannerPage, { tripId: trip.id }), 'ORGANIZER', (client) => client.setQueryData(interactionKeys.votes(trip.id, item.id), [{ ...vote, status: 'CLOSED', nextAction: 'AWAITING_RESOLUTION' }]));
  assert.match(markup, /Xử lý kết quả/);
  assert.doesNotMatch(markup, /Hủy bình chọn|Sửa thời hạn/);
  const cancellable = render(h(TripPlannerPage, { tripId: trip.id }), 'ORGANIZER', (client) => client.setQueryData(interactionKeys.votes(trip.id, item.id), [{ ...vote, status: 'CLOSED', nextAction: 'ORGANIZER_CHOOSE_OR_CANCEL' }]));
  assert.match(cancellable, /Hủy bình chọn/);
});
