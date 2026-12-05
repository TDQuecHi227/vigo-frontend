import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import axios from 'axios';

globalThis.localStorage = { getItem: () => null };
const vite = await createServer({ configFile: false, envDir: false, optimizeDeps: { noDiscovery: true, include: [] }, resolve: { alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) } }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule('/src/' + file);
const { hasCoordinates, placeErrorMessage, formatDistance, formatDuration, placeMapUrl } = await load('features/place/utils/placePresentation.ts');
const { routeStopKey, routeMatches } = await load('features/trip-planner/utils/routeStops.ts');
const { placeApi } = await load('features/place/api/placeApi.ts');
const { itineraryApi } = await load('features/trip-planner/api/itineraryApi.ts');
const { axiosClient } = await load('lib/axiosClient.ts');
const { dayRouteOptions } = await load('features/trip-planner/hooks/useDayRoute.ts');
const { resolvedPlaceOptions } = await load('features/place/hooks/usePlaceSearch.ts');
const { getTripErrorMessage } = await load('features/trip/api/tripError.ts');
const places = {
  a: { id: 'a', latitude: 16.05, longitude: 108.2, updatedAt: '2026-12-03T00:00:00Z' },
  b: { id: 'b', latitude: 16.07, longitude: 108.25 },
};
const day = { id: 'day-a', dayNumber: 1, items: [{ id: 'two', order: 2, placeId: 'b', version: 1 }, { id: 'blank', order: 1 }, { id: 'one', order: 0, placeId: 'a', version: 2 }] };
const route = { dayNumber: 1, vehicle: 'car', legs: [{ fromItemId: 'one', fromPlaceId: 'a', toItemId: 'two', toPlaceId: 'b' }] };

test('coordinates accept zero and reject incomplete, non-finite and out-of-range pairs', () => {
  assert.equal(hasCoordinates({ latitude: 0, longitude: 0 }), true);
  for (const value of [null, {}, { latitude: 16 }, { latitude: null, longitude: 108 }, { latitude: 91, longitude: 0 }, { latitude: 0, longitude: 181 }, { latitude: NaN, longitude: 108 }]) assert.equal(hasCoordinates(value), false);
});

test('stop keys use actual order and only confirmed internal places with valid coordinates', () => {
  assert.deepEqual(routeStopKey(day, places).map((stop) => stop.slice(0, 2)), [['one', 'a'], ['two', 'b']]);
  assert.equal(routeStopKey(day, { a: { ...places.a, latitude: null }, b: places.b }).length, 1);
  assert.notDeepEqual(routeStopKey(day, places), routeStopKey(day, { ...places, a: { ...places.a, latitude: 16.1 } }));
  assert.notDeepEqual(routeStopKey(day, places), routeStopKey({ ...day, items: day.items.map((item) => ({ ...item, version: 99 })) }, places));
});

test('stale routes are rejected after vehicle, day, order or attached place changes', () => {
  assert.equal(routeMatches(route, day, 'car', places), true);
  assert.equal(routeMatches(route, day, 'bike', places), false);
  assert.equal(routeMatches(route, { ...day, dayNumber: 2 }, 'car', places), false);
  assert.equal(routeMatches(route, { ...day, items: day.items.map((item) => ({ ...item, order: 2 - item.order })) }, 'car', places), false);
  assert.equal(routeMatches({ ...route, legs: [{ ...route.legs[0], toPlaceId: 'outdated' }] }, day, 'car', places), false);
  assert.equal(routeMatches(null, day, 'car', places), false);
});

test('route queries require at least two valid stops and have separate vehicle/stop keys', () => {
  assert.equal(dayRouteOptions('trip', day, 'car', places).enabled, true);
  assert.equal(dayRouteOptions('trip', day, 'car', { a: places.a }).enabled, false);
  assert.equal(dayRouteOptions('', day, 'car', places).enabled, false);
  assert.equal(dayRouteOptions('trip', day, 'car', places, false).enabled, false);
  assert.notDeepEqual(dayRouteOptions('trip', day, 'car', places).queryKey, dayRouteOptions('trip', day, 'bike', places).queryKey);
});

test('Goong configuration, rate limit and connectivity errors are not treated as empty results', () => {
  const failure = (status, data) => new axios.AxiosError('failure', undefined, undefined, undefined, { status, data });
  assert.match(placeErrorMessage(failure(503, { code: 'PLACES_NOT_CONFIGURED' })), /chưa được bật/);
  assert.match(placeErrorMessage(failure(429, {})), /nhiều yêu cầu/);
  assert.match(placeErrorMessage(new axios.AxiosError('offline')), /Kiểm tra mạng/);
  assert.match(placeErrorMessage(failure(502, { message: 'Provider unavailable' })), /Provider unavailable/);
});

test('distance, duration and external map URLs use real coordinates and estimates', () => {
  assert.equal(formatDistance(1234), '1.2 km');
  assert.equal(formatDistance(350), '350 m');
  assert.equal(formatDuration(3660), '1 giờ 1 phút');
  assert.equal(formatDuration(20), '1 phút');
  assert.equal(formatDistance(NaN), '—');
  const url = new URL(placeMapUrl({ latitude: 0, longitude: 108 }));
  assert.equal(url.origin, 'https://www.google.com');
  assert.equal(url.searchParams.get('query'), '0,108');
});

test('Places and Route API preserve DTOs, signals, vehicle and internal/external ID separation', async () => {
  const calls = [];
  const oldAdapter = axiosClient.defaults.adapter;
  const abort = new AbortController();
  axiosClient.defaults.adapter = async (config) => {
    calls.push(config);
    const data = config.url.endsWith('/resolve') ? { id: 'internal-id', externalPlaceId: 'goong-id', latitude: 16, longitude: 108 } : config.url.endsWith('/route') ? { tripId: 'trip', dayNumber: 1, vehicle: 'bike', legs: [], polyline: [] } : { results: [{ externalPlaceId: 'goong-id', name: 'Cafe', latitude: null, longitude: null }], offset: 0, limit: 15, nextOffset: null };
    return { config, data, status: 200, statusText: 'OK', headers: {} };
  };
  try {
    const results = await placeApi.searchPlaces({ q: 'cafe', category: 'FOOD', latitude: 0, longitude: 108, limit: 15 }, abort.signal);
    assert.equal(results[0].latitude, null);
    assert.equal(calls[0].signal, abort.signal);
    assert.equal(calls[0].params.latitude, 0);
    assert.equal(calls[0].params.offset, undefined);
    const resolved = await resolvedPlaceOptions('goong-id').queryFn();
    assert.equal(resolved.id, 'internal-id');
    assert.deepEqual(JSON.parse(calls[1].data), { externalPlaceId: 'goong-id' });
    await placeApi.getPlaceById(resolved.id, abort.signal);
    assert.equal(calls[2].url, '/places/internal-id');
    const actualRoute = await itineraryApi.getDayRoute('trip', 1, 'bike', abort.signal);
    assert.equal(actualRoute.vehicle, 'bike');
    assert.deepEqual(calls[3].params, { vehicle: 'bike' });
    assert.equal(calls[3].signal, abort.signal);
  } finally { axiosClient.defaults.adapter = oldAdapter; }
});

test('aborted searches never retry or resolve a place', async () => {
  const old = axiosClient.defaults.adapter;
  let calls = 0;
  axiosClient.defaults.adapter = async () => { calls++; throw new Error('should not start'); };
  const abort = new AbortController(); abort.abort();
  try {
    await assert.rejects(placeApi.searchPlaces({ q: 'old' }, abort.signal), (error) => axios.isCancel(error));
    assert.equal(calls, 0);
  } finally { axiosClient.defaults.adapter = old; }
});

test('trip creation distinguishes connection failure from timeout and a server validation response', () => {
  assert.match(getTripErrorMessage(new axios.AxiosError('Network Error', 'ERR_NETWORK')), /Chưa thể kết nối/);
  assert.match(getTripErrorMessage(new axios.AxiosError('timeout', 'ECONNABORTED')), /phản hồi quá lâu/);
  assert.equal(getTripErrorMessage(new axios.AxiosError('Bad Request', undefined, undefined, undefined, { status: 400, data: { message: 'Ngày kết thúc không hợp lệ.' } })), 'Ngày kết thúc không hợp lệ.');
  assert.equal(getTripErrorMessage(new axios.AxiosError('Bad Gateway', undefined, undefined, undefined, { status: 502, data: '<html>proxy error</html>' }), 'Không tạo được chuyến đi.'), 'Không tạo được chuyến đi.');
});
