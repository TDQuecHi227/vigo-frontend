import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { startGoogleOAuth } from '../src/features/auth/lib/googleOAuth.ts';

const session = {
  accessToken: 'vigo-access', refreshToken: 'vigo-refresh', tokenType: 'Bearer', expiresIn: 900, sessionId: 'session-1',
  user: { id: 'user-1', displayName: 'Minh Anh', email: 'anh@example.com', authProvider: 'GOOGLE', status: 'ACTIVE', systemRole: 'USER' },
};
const originalWindow = globalThis.window;
afterEach(() => { if (originalWindow) globalThis.window = originalWindow; else delete globalThis.window; });

function browser({ blocked = false } = {}) {
  const listeners = new Set();
  const timers = new Map();
  const intervals = new Map();
  let id = 0;
  const popup = { closed: false, focus() {}, close() { this.closed = true; } };
  const opened = [];
  globalThis.window = {
    location: { origin: 'http://localhost:5173' }, screenX: 0, screenY: 0, outerWidth: 1440, outerHeight: 900,
    open: (...args) => { opened.push(args); return blocked ? null : popup; },
    addEventListener: (name, handler) => { if (name === 'message') listeners.add(handler); },
    removeEventListener: (name, handler) => { if (name === 'message') listeners.delete(handler); },
    setTimeout: (handler, duration) => { timers.set(++id, { handler, duration }); return id; },
    clearTimeout: (key) => timers.delete(key),
    setInterval: (handler) => { intervals.set(++id, handler); return id; },
    clearInterval: (key) => intervals.delete(key),
  };
  return {
    popup, timers, intervals, opened, listeners,
    message(data, { origin = 'http://localhost:8083', source = popup } = {}) {
      for (const listener of [...listeners]) listener({ origin, source, data });
    },
    timeout(duration) { for (const item of [...timers.values()]) if (item.duration === duration) item.handler(); },
    assertClean() { assert.equal(listeners.size + timers.size + intervals.size, 0); },
  };
}
const success = { type: 'vigo:auth:google', response: { success: true, data: session } };

test('opens the existing Spring authorization route and accepts only its popup result', async () => {
  const host = browser();
  const promise = startGoogleOAuth('http://localhost:8083/api/', new AbortController().signal);
  assert.equal(host.opened[0][0], 'http://localhost:8083/api/oauth2/authorization/google');
  host.message(success, { origin: 'https://attacker.example' });
  host.message(success, { source: {} });
  host.message({ type: 'unrelated' });
  assert.equal(host.listeners.size, 1);
  host.message(success);
  assert.deepEqual(await promise, session);
  assert.equal(host.popup.closed, true);
  host.assertClean();
});

test('supports a same-origin API prefix without dropping its context path', async () => {
  const host = browser();
  const promise = startGoogleOAuth('/api', new AbortController().signal);
  assert.equal(host.opened[0][0], 'http://localhost:5173/api/oauth2/authorization/google');
  host.message(success, { origin: 'http://localhost:5173' });
  await promise;
  host.assertClean();
});

test('handles a verified Google account that has no display name', async () => {
  const host = browser();
  const promise = startGoogleOAuth('http://localhost:8083/api', new AbortController().signal);
  host.message({ ...success, response: { success: true, data: { ...session, user: { ...session.user, displayName: null } } } });
  assert.equal((await promise).user.displayName, 'Bạn');
  host.assertClean();
});

test('rejects a trusted popup with malformed tokens or an unexpected provider', async () => {
  for (const data of [{ ...session, accessToken: '' }, { ...session, user: { ...session.user, authProvider: 'LOCAL' } }]) {
    const host = browser();
    const promise = startGoogleOAuth('http://localhost:8083/api', new AbortController().signal);
    host.message({ type: 'vigo:auth:google', response: { success: true, data } });
    await assert.rejects(promise, /không hợp lệ/);
    host.assertClean();
  }
});

test('surfaces backend account conflicts rather than silently linking a password account', async () => {
  const host = browser();
  const promise = startGoogleOAuth('http://localhost:8083/api', new AbortController().signal);
  host.message({ type: 'vigo:auth:google', response: { success: false, code: 'ACCOUNT_LINK_REQUIRED', message: 'Email đã có tài khoản. Cần đăng nhập tài khoản hiện có để liên kết Google' } });
  await assert.rejects(promise, /Email đã có tài khoản/);
  host.assertClean();
});

test('a blocked popup fails immediately and leaves no listener or timer', async () => {
  const host = browser({ blocked: true });
  await assert.rejects(startGoogleOAuth('http://localhost:8083/api', new AbortController().signal), /chặn cửa sổ Google/);
  host.assertClean();
});

test('closing the popup allows a queued result to arrive during the grace period', async () => {
  const host = browser();
  const promise = startGoogleOAuth('http://localhost:8083/api', new AbortController().signal);
  host.popup.closed = true;
  for (const handler of host.intervals.values()) handler();
  host.message(success);
  await promise;
  host.assertClean();
});

test('cancelling or timing out releases the popup and permits a fresh attempt', async () => {
  const host = browser();
  let promise = startGoogleOAuth('http://localhost:8083/api', new AbortController().signal);
  host.popup.closed = true;
  for (const handler of host.intervals.values()) handler();
  host.timeout(500);
  await assert.rejects(promise, /đóng cửa sổ Google/);
  host.assertClean();

  host.popup.closed = false;
  promise = startGoogleOAuth('http://localhost:8083/api', new AbortController().signal);
  host.timeout(300_000);
  await assert.rejects(promise, /hết thời gian chờ/);
  host.assertClean();
});

test('unmount cancellation closes the popup without leaving a pending sign-in', async () => {
  const host = browser();
  const controller = new AbortController();
  const promise = startGoogleOAuth('http://localhost:8083/api', controller.signal);
  controller.abort();
  await assert.rejects(promise, { name: 'AbortError' });
  assert.equal(host.popup.closed, true);
  host.assertClean();
});

test('already aborted requests and invalid URLs never open a popup', async () => {
  const host = browser();
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(startGoogleOAuth('http://localhost:8083/api', controller.signal), { name: 'AbortError' });
  for (const url of ['javascript:alert(1)', 'https://user:secret@example.com/api', 'https://example.com/api?unexpected=1']) {
    await assert.rejects(startGoogleOAuth(url, new AbortController().signal), /chưa hợp lệ/);
  }
  assert.equal(host.opened.length, 0);
  host.assertClean();
});
