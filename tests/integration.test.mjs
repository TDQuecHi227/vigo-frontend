import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import axios from 'axios';

// Exercise the real TS modules and intercept transport only; no production mocks.
const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};
globalThis.window = new EventTarget();
const server = await createServer({
  configFile: false,
  envDir: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
after(() => server.close());
const load = (path) => server.ssrLoadModule('/src/' + path);
const { SseParser } = await load('features/collaboration/api/sseParser.ts');
const { createSnapshotCoordinator } = await load('features/collaboration/api/snapshotCoordinator.ts');
const { createIdempotencySlot } = await load('features/interaction/lib/idempotency.ts');
const { confirmableOptions } = await load('features/interaction/lib/votePresentation.ts');
const { dateInTrip, tripInstant } = await load('features/trip-planner/utils/schedule.ts');
const { safeExternalUrl } = await load('features/place/lib/mapUrl.ts');
const { useAuthStore } = await load('features/auth/stores/authStore.ts');
const { refreshAuthSession } = await load('lib/authSession.ts');
const { axiosClient } = await load('lib/axiosClient.ts');
const { runTripEvents, waitForReconnect } = await load('features/collaboration/api/tripEventsClient.ts');
const { itineraryApi } = await load('features/trip-planner/api/itineraryApi.ts');
const { placeApi } = await load('features/place/api/placeApi.ts');
const { voteApi } = await load('features/interaction/api/voteApi.ts');
const { commentApi } = await load('features/interaction/api/commentApi.ts');
const deferred = () => {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
};
const session = (suffix = 'old', userId = 'user-a') => ({
  user: { id: userId, displayName: 'Test user', email: 'test@example.invalid', authProvider: 'LOCAL', status: 'ACTIVE', systemRole: 'USER' },
  accessToken: 'access-' + suffix, refreshToken: 'refresh-' + suffix,
  tokenType: 'Bearer', expiresIn: 900, sessionId: 'test-session',
});
const reply = (config, data, status = 200) => ({ config, data, status, statusText: String(status), headers: {} });
const unauthorized = (config) => new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, reply(config, {}, 401));

test('SSE parses split CRLF, UTF-8, comments, multiline data and multiple frames', () => {
  const frames = [];
  const parser = new SseParser((frame) => frames.push(frame));
  const encoded = new TextEncoder().encode(': heartbeat\r\nevent: STREAM_READY\r\ndata: {}\r\n\r\nevent: COMMENT_CREATED\r\nid: 7\r\ndata: Đà Nẵng\r\ndata: cùng nhau\r\n\r\n');
  const decoder = new TextDecoder();
  for (const byte of encoded) parser.push(decoder.decode(new Uint8Array([byte]), { stream: true }));
  assert.deepEqual(frames, [
    { event: 'STREAM_READY', data: '{}', id: undefined },
    { event: 'COMMENT_CREATED', data: 'Đà Nẵng\ncùng nhau', id: '7' },
  ]);
  parser.push('data: incomplete');
  assert.equal(frames.length, 2);
});

test('events arriving during a snapshot trigger one follow-up snapshot', async () => {
  const first = deferred();
  let reads = 0;
  const coordinator = createSnapshotCoordinator(async () => { reads++; if (reads === 1) await first.promise; });
  const pending = coordinator.request();
  coordinator.request(); coordinator.request();
  assert.equal(reads, 1);
  first.resolve();
  await pending;
  assert.equal(reads, 2);
  coordinator.dispose();
  await coordinator.request();
  assert.equal(reads, 2);
});

test('idempotency reuses a key for a retry and replaces it for a new intent', () => {
  const slot = createIdempotencySlot();
  const body = { action: 'confirm', expectedVersion: 3, optionId: 'p1' };
  const first = slot.keyFor(body);
  assert.equal(slot.keyFor({ ...body }), first);
  assert.notEqual(slot.keyFor({ ...body, expectedVersion: 4 }), first);
  slot.clear();
  assert.notEqual(slot.keyFor(body), first);
});

test('confirmation choices follow server nextAction; running votes cannot be confirmed', () => {
  const options = [{ id: 'a', voteCount: 2 }, { id: 'b', voteCount: 2 }, { id: 'c', voteCount: 1 }];
  assert.deepEqual(confirmableOptions({ options, nextAction: 'VOTING' }), []);
  assert.deepEqual(confirmableOptions({ options, nextAction: 'FOLLOW_RUNOFF' }), []);
  assert.deepEqual(confirmableOptions({ options, nextAction: 'ORGANIZER_CHOOSE_TIED_OPTION' }).map((v) => v.id), ['a', 'b']);
  assert.equal(confirmableOptions({ options, nextAction: 'ORGANIZER_CHOOSE_OR_CANCEL' }).length, 3);
});

test('trip calendar uses Vietnam dates across UTC midnight', () => {
  assert.equal(dateInTrip('2026-11-16T18:00:00Z'), '2026-11-17');
  assert.equal(tripInstant('2026-11-17'), '2026-11-16T17:00:00.000Z');
  assert.equal(tripInstant('2026-11-17', true), '2026-11-17T16:59:59.000Z');
});

test('external map links reject executable and non-web schemes', () => {
  assert.equal(safeExternalUrl('javascript:alert(1)'), undefined);
  assert.equal(safeExternalUrl('data:text/html,hello'), undefined);
  assert.equal(safeExternalUrl('https://maps.example/place'), 'https://maps.example/place');
});

test('parallel REST 401s and SSE share a refresh; late 401 reuses rotated token', async () => {
  useAuthStore.getState().setSession(session());
  const gate = deferred();
  let rotations = 0;
  const previous = axios.defaults.adapter;
  axios.defaults.adapter = async (config) => { rotations++; await gate.promise; return reply(config, { success: true, data: session('new') }); };
  axiosClient.defaults.adapter = async (config) => {
    if (config.headers.Authorization === 'Bearer access-old') throw unauthorized(config);
    return reply(config, config.headers.Authorization);
  };
  try {
    const requests = Promise.all([axiosClient.get('/trips/one'), axiosClient.get('/trips/two'), refreshAuthSession('access-old')]);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(rotations, 1);
    gate.resolve();
    const [first, second, streamToken] = await requests;
    assert.equal(first.data, 'Bearer access-new');
    assert.equal(second.data, first.data);
    assert.equal(streamToken, 'access-new');
    assert.equal(await refreshAuthSession('access-old'), 'access-new');
    assert.equal(rotations, 1);
    assert.equal(useAuthStore.getState().accessToken, storage.get('vigo_access_token'));
    assert.equal(useAuthStore.getState().refreshToken, 'refresh-new');
  } finally { axios.defaults.adapter = previous; }
});

test('a delayed refresh cannot restore an account after logout', async () => {
  useAuthStore.getState().setSession(session());
  const gate = deferred();
  const previous = axios.defaults.adapter;
  axios.defaults.adapter = async (config) => { await gate.promise; return reply(config, { success: true, data: session('late') }); };
  try {
    const refresh = refreshAuthSession('access-old');
    useAuthStore.getState().clearAuth();
    gate.resolve();
    await assert.rejects(refresh, /thay đổi/);
    assert.equal(useAuthStore.getState().isAuthenticated, false);
    assert.equal(storage.get('vigo_access_token'), undefined);
  } finally { axios.defaults.adapter = previous; }
});

test('a request from an old account is never retried as the newly logged-in account', async () => {
  useAuthStore.getState().setSession(session());
  const started = deferred();
  const gate = deferred();
  let calls = 0;
  axiosClient.defaults.adapter = async (config) => { calls++; started.resolve(); await gate.promise; throw unauthorized(config); };
  const request = axiosClient.patch('/trips/one', { name: 'Old account edit' });
  await started.promise;
  useAuthStore.getState().setSession(session('other', 'user-b'));
  gate.resolve();
  await assert.rejects(request);
  assert.equal(calls, 1);
  assert.equal(useAuthStore.getState().user.id, 'user-b');
});

test('late success from an old session is discarded', async () => {
  useAuthStore.getState().setSession(session());
  const started = deferred();
  const gate = deferred();
  axiosClient.defaults.adapter = async (config) => { started.resolve(); await gate.promise; return reply(config, { private: 'old account' }); };
  const request = axiosClient.get('/trips/one');
  await started.promise;
  useAuthStore.getState().setSession(session('other', 'user-b'));
  gate.resolve();
  await assert.rejects(request, (error) => axios.isCancel(error));
});

test('a second REST 401 after refresh expires the session without looping', async () => {
  useAuthStore.getState().setSession(session());
  let calls = 0;
  const previous = axios.defaults.adapter;
  axios.defaults.adapter = async (config) => reply(config, { success: true, data: session('new') });
  axiosClient.defaults.adapter = async (config) => { calls++; throw unauthorized(config); };
  try {
    await assert.rejects(axiosClient.get('/trips/one'));
    assert.equal(calls, 2);
    assert.equal(useAuthStore.getState().isAuthenticated, false);
  } finally { axios.defaults.adapter = previous; }
});

test('SSE uses Bearer headers, ignores pre-READY events, and refreshes once on 401', async () => {
  useAuthStore.getState().setSession(session());
  const controller = new AbortController();
  const previousFetch = globalThis.fetch;
  const previousAdapter = axios.defaults.adapter;
  const opens = [];
  const events = [];
  let ready = 0;
  axios.defaults.adapter = async (config) => reply(config, { success: true, data: session('stream') });
  globalThis.fetch = async (url, config) => {
    opens.push({ url, config });
    if (opens.length === 1) return new Response(null, { status: 401 });
    return new Response('event: COMMENT_CREATED\ndata: ignored\n\nevent: STREAM_READY\ndata: {}\n\nevent: VOTE_UPDATED\ndata: {}\n\n', { headers: { 'Content-Type': 'text/event-stream' } });
  };
  try {
    await runTripEvents('trip-one', { signal: controller.signal, state() {}, ready() { ready++; }, event(frame) { events.push(frame.event); controller.abort(); } });
    assert.equal(ready, 1);
    assert.deepEqual(events, ['VOTE_UPDATED']);
    assert.equal(opens.length, 2);
    assert.equal(opens[0].config.headers.Authorization, 'Bearer access-old');
    assert.equal(opens[1].config.headers.Authorization, 'Bearer access-stream');
    assert.equal(opens[0].url, '/api/trips/trip-one/events');
    assert.equal(opens[0].url.includes('access-'), false);
  } finally { globalThis.fetch = previousFetch; axios.defaults.adapter = previousAdapter; }
});

test('SSE stops after forbidden and abort cancels a reconnect delay', async () => {
  useAuthStore.getState().setSession(session());
  const controller = new AbortController();
  const previous = globalThis.fetch;
  let count = 0;
  const states = [];
  globalThis.fetch = async () => { count++; return new Response(null, { status: 403 }); };
  try {
    await runTripEvents('trip-one', { signal: controller.signal, state(value) { states.push(value); }, ready() { assert.fail('forbidden stream'); }, event() {} });
    assert.deepEqual(states, ['connecting', 'forbidden']);
    assert.equal(count, 1);
    const waiting = waitForReconnect(30_000, controller.signal);
    controller.abort();
    await assert.rejects(waiting);
  } finally { globalThis.fetch = previous; }
});

test('SSE reconnect takes a new snapshot on READY after the connection closes', async () => {
  useAuthStore.getState().setSession(session());
  const controller = new AbortController();
  const previous = globalThis.fetch;
  let ready = 0;
  let connections = 0;
  globalThis.fetch = async () => { connections++; return new Response('event: STREAM_READY\ndata: {}\n\n', { headers: { 'Content-Type': 'text/event-stream' } }); };
  try {
    await runTripEvents('trip-one', { signal: controller.signal, state() {}, ready() { ready++; if (ready === 2) controller.abort(); }, event() {} });
    assert.equal(ready, 2);
    assert.equal(connections, 2);
  } finally { globalThis.fetch = previous; }
});

test('late unauthorized SSE from the old account cannot expire the new account', async () => {
  useAuthStore.getState().setSession(session());
  const gate = deferred();
  const previous = globalThis.fetch;
  globalThis.fetch = async () => { await gate.promise; return new Response(null, { status: 401 }); };
  try {
    const running = runTripEvents('trip-one', { signal: new AbortController().signal, state() {}, ready() {}, event() {} });
    useAuthStore.getState().setSession(session('other', 'user-b'));
    gate.resolve();
    await running;
    assert.equal(useAuthStore.getState().isAuthenticated, true);
    assert.equal(useAuthStore.getState().user.id, 'user-b');
  } finally { globalThis.fetch = previous; }
});

test('API contracts preserve raw DTOs, expected versions, internal IDs and idempotency keys', async () => {
  useAuthStore.getState().setSession(session());
  const calls = [];
  axiosClient.defaults.adapter = async (config) => {
    calls.push(config);
    return reply(config, config.url.includes('/resolve') ? { id: 'internal-place', place: { name: 'Resolved' } } : { id: 'raw-dto', content: [], page: { totalPages: 0 } });
  };
  const resolved = await placeApi.resolve('external-provider-id');
  assert.equal(resolved.id, 'internal-place');
  const item = await itineraryApi.update('trip', 'item', { title: 'Visit', startTime: '08:00', endTime: '09:00', note: '', expectedVersion: 7 });
  assert.equal(item.id, 'raw-dto');
  await voteApi.add('trip', 'item', { placeId: resolved.id, expectedVersion: 8 }, 'same-intent-key');
  await voteApi.withdraw('trip', 'vote', 9);
  await voteApi.lifecycle('trip', 'vote', 'confirm', { optionId: 'option', expectedVersion: 10, expectedItemVersion: 7 }, 'confirmation-key');
  await commentApi.remove('trip', 'comment', 3);
  assert.deepEqual(JSON.parse(calls[0].data), { externalPlaceId: 'external-provider-id' });
  assert.equal(calls[1].url, '/trips/trip/itinerary/items/item');
  assert.equal(JSON.parse(calls[1].data).expectedVersion, 7);
  assert.equal(JSON.parse(calls[2].data).placeId, 'internal-place');
  assert.equal(calls[2].headers['Idempotency-Key'], 'same-intent-key');
  assert.deepEqual(calls[3].params, { expectedVersion: 9 });
  assert.deepEqual(JSON.parse(calls[4].data), { optionId: 'option', expectedVersion: 10, expectedItemVersion: 7 });
  assert.equal(calls[4].headers['Idempotency-Key'], 'confirmation-key');
  assert.deepEqual(calls[5].params, { expectedVersion: 3 });
});

test('409 preserves the submitted version and never refreshes or retries the mutation automatically', async () => {
  useAuthStore.getState().setSession(session());
  const previous = axios.defaults.adapter;
  let writes = 0;
  let refreshes = 0;
  axios.defaults.adapter = async () => { refreshes++; assert.fail('409 is not an auth refresh'); };
  axiosClient.defaults.adapter = async (config) => {
    writes++;
    assert.equal(JSON.parse(config.data).expectedVersion, 4);
    throw new axios.AxiosError('Version conflict', 'ERR_BAD_REQUEST', config, undefined, reply(config, { code: 'VERSION_CONFLICT' }, 409));
  };
  try {
    await assert.rejects(itineraryApi.update('trip', 'item', { title: 'Conflicting edit', startTime: '08:00', endTime: '09:00', expectedVersion: 4 }), (error) => error.response.status === 409);
    assert.equal(writes, 1);
    assert.equal(refreshes, 0);
    assert.equal(useAuthStore.getState().isAuthenticated, true);
  } finally { axios.defaults.adapter = previous; }
});
