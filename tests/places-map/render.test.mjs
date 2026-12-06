import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';

globalThis.localStorage = { getItem: () => null };
const vite = await createServer({ configFile: false, envDir: false, plugins: [react()], optimizeDeps: { noDiscovery: true, include: [] }, resolve: { alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) } }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule('/src/' + file);
const { PlaceSearch } = await load('features/place/components/PlaceSearch.tsx');
const { PlaceDetails } = await load('features/place/components/PlaceDetails.tsx');
const { MapRouteSummary } = await load('features/trip-planner/components/MapRouteSummary.tsx');
const { MapStopList } = await load('features/trip-planner/components/MapStopList.tsx');
const result = { externalPlaceId: 'goong-cafe', name: 'Cà phê ven sông', address: 'Đà Nẵng', categories: ['cafe'] };
const render = (element, configure = () => {}) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false, staleTime: Infinity, gcTime: 0 } } });
  configure(client);
  try { return renderToStaticMarkup(h(QueryClientProvider, { client }, element)); }
  finally { client.clear(); }
};
const searchProps = { destination: 'Đà Nẵng', latitude: 16, longitude: 108, category: 'FOOD', onSelect() {} };
const searchKey = ['place-search', '', 'FOOD', 16, 108];

test('search renders real results with details, selection and Goong attribution', () => {
  const markup = render(h(PlaceSearch, searchProps), (client) => client.setQueryData(searchKey, [result]));
  assert.match(markup, /Cà phê ven sông/);
  assert.match(markup, /Chi tiết Cà phê ven sông/);
  assert.match(markup, /Đề xuất Cà phê ven sông/);
  assert.match(markup, /Goong Maps/);
  assert.doesNotMatch(markup, /<img|unsplash|Vũng Tàu/);
});

test('viewer can inspect search results without write or drag controls', () => {
  const markup = render(h(PlaceSearch, { ...searchProps, canSelect: false }), (client) => client.setQueryData(searchKey, [result]));
  assert.match(markup, /Cà phê ven sông/);
  assert.match(markup, /Chi tiết/);
  assert.doesNotMatch(markup, /data-place-select|>Đề xuất</);
  assert.doesNotMatch(markup, /draggable="true"/);
});

test('provider error is visible and not rendered as empty search', () => {
  const markup = render(h(PlaceSearch, searchProps), (client) => {
    const query = client.getQueryCache().build(client, { queryKey: searchKey });
    query.setState({ status: 'error', fetchStatus: 'idle', error: new axios.AxiosError('unavailable', undefined, undefined, undefined, { status: 503, data: { code: 'PLACES_NOT_CONFIGURED' } }) });
  });
  assert.match(markup, /chưa được bật/);
  assert.match(markup, /Thử lại/);
  assert.doesNotMatch(markup, /Chưa tìm thấy kết quả/);
});

test('an empty successful search shows a distinct empty state', () => {
  const markup = render(h(PlaceSearch, searchProps), (client) => client.setQueryData(searchKey, []));
  assert.match(markup, /Chưa tìm thấy kết quả phù hợp/);
  assert.doesNotMatch(markup, /role="alert"/);
});

test('resolved place preview accepts zero coordinates and remains explicitly outside the itinerary', () => {
  const markup = render(h(PlaceDetails, { result, onSelect() {}, onPreview() {}, canSelect: false }), (client) => client.setQueryData(['place-resolve', result.externalPlaceId], { ...result, id: 'internal-id', latitude: 0, longitude: 108 }));
  assert.match(markup, /Xem trên bản đồ/);
  assert.match(markup, /sau khi nhóm chốt bình chọn/);
  assert.doesNotMatch(markup, /Đề xuất địa điểm này/);
  const missing = render(h(PlaceDetails, { result, onSelect() {}, onPreview() {}, canSelect: true }), (client) => client.setQueryData(['place-resolve', result.externalPlaceId], { ...result, id: 'internal-id', latitude: null, longitude: null }));
  assert.doesNotMatch(missing, /Xem trên bản đồ|href=/);
});

const stops = [
  { orderNumber: 1, dayId: 'day', dayNumber: 1, dayLabel: 'Ngày 1', color: '#2563EB', item: { id: 'item-a' }, place: { id: 'a', name: 'Điểm A', latitude: 16, longitude: 108 } },
  { orderNumber: 3, dayId: 'day', dayNumber: 1, dayLabel: 'Ngày 1', color: '#2563EB', item: { id: 'item-b' }, place: { id: 'b', name: 'Điểm B', latitude: 16.1, longitude: 108.1 } },
];
test('route failure retains a retry and a clear straight-line explanation without stale totals', () => {
  const markup = render(h(MapRouteSummary, { scope: 'day', stops, loading: false, vehicle: 'car', error: new Error('Tuyến đường chưa khả dụng'), onRetry() {} }));
  assert.match(markup, /Tuyến đường chưa khả dụng/);
  assert.match(markup, /Thử lại/);
  assert.match(markup, /không dùng để ước tính quãng đường/);
  assert.doesNotMatch(markup, /0 km|0 phút/);
});

test('route summary renders actual leg names, distance and duration', () => {
  const markup = render(h(MapRouteSummary, { scope: 'day', stops, loading: false, vehicle: 'bike', route: { totalDistanceMeters: 2300, totalDurationSeconds: 600, polyline: [{ latitude: 16, longitude: 108 }], legs: [{ fromItemId: 'item-a', toItemId: 'item-b', distanceMeters: 2300, durationSeconds: 600 }] } }));
  assert.match(markup, /Xe máy/);
  assert.match(markup, /Điểm A.*Điểm B/);
  assert.match(markup, /2.3 km/);
  assert.match(markup, /10 phút/);
});

test('stop list preserves activity numbering and exposes selection outside the map canvas', () => {
  const markup = render(h(MapStopList, { stops, scope: 'day', selectedItemId: 'item-b', currentDay: { items: [{ id: 'item-a', placeId: 'a' }, { id: 'item-b', placeId: 'b' }] }, onSelect() {} }));
  assert.match(markup, /aria-pressed="true"/);
  assert.match(markup, />3</);
  assert.match(markup, /Mở địa điểm trên Google Maps/);
});
