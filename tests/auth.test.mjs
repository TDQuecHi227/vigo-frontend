import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import axios, { AxiosError, AxiosHeaders } from 'axios';
import { loginSchema, registerSchema, resetPasswordSchema } from '../src/features/auth/schemas/auth.schemas.ts';

const registration = {
  displayName: 'Nguyễn Minh Anh', email: 'minhanh@example.com',
  password: 'hanhtrinh123', confirmPassword: 'hanhtrinh123', acceptTerms: true,
};

test('registration trims identity fields while preserving the password', () => {
  const values = registerSchema.parse({ ...registration, displayName: '  Minh Anh  ', email: '  minhanh@example.com  ', password: ' hanhtrinh123 ', confirmPassword: ' hanhtrinh123 ' });
  assert.equal(values.displayName, 'Minh Anh');
  assert.equal(values.email, 'minhanh@example.com');
  assert.equal(values.password, ' hanhtrinh123 ');
});

test('registration requires valid email, confirmation and consent', () => {
  for (const changes of [{ email: 'minhanh' }, { confirmPassword: 'different' }, { acceptTerms: false }, { password: '        ', confirmPassword: '        ' }]) {
    assert.equal(registerSchema.safeParse({ ...registration, ...changes }).success, false);
  }
});

test('new passwords follow the backend UTF-8 limit without imposing strength suggestions', () => {
  assert.equal(resetPasswordSchema.safeParse({ password: 'a'.repeat(72), confirmPassword: 'a'.repeat(72) }).success, true);
  assert.equal(resetPasswordSchema.safeParse({ password: 'a'.repeat(73), confirmPassword: 'a'.repeat(73) }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ password: 'ế'.repeat(25), confirmPassword: 'ế'.repeat(25) }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ password: 'ế'.repeat(24), confirmPassword: 'ế'.repeat(24) }).success, true);
  assert.equal(resetPasswordSchema.safeParse({ password: 'abcdefgh', confirmPassword: 'abcdefgh' }).success, true);
  assert.equal(resetPasswordSchema.safeParse({ password: '1234567', confirmPassword: '1234567' }).success, false);
});

test('login accepts existing shorter passwords and rejects missing fields', () => {
  assert.equal(loginSchema.safeParse({ email: 'minhanh@example.com', password: 'legacy' }).success, true);
  assert.equal(loginSchema.safeParse({ email: '', password: '' }).success, false);
});

let vite;
let client;
let keys;
const storage = new Map();
const expiredEvents = [];
const originalAdapter = axios.defaults.adapter;

before(async () => {
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  };
  globalThis.window = { dispatchEvent: (event) => { expiredEvents.push(event.type); return true; } };
  vite = await createServer({
    configFile: false, server: { middlewareMode: true }, appType: 'custom',
    resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  });
  ({ axiosClient: client } = await vite.ssrLoadModule('/src/lib/axiosClient.ts'));
  ({ STORAGE_KEYS: keys } = await vite.ssrLoadModule('/src/config/constants.ts'));
});

after(async () => {
  axios.defaults.adapter = originalAdapter;
  delete globalThis.localStorage;
  delete globalThis.window;
  await vite?.close();
});

function response(config, status, data) {
  return { config, status, statusText: String(status), headers: {}, data };
}

function unauthorized(config) {
  return new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, {}, response(config, 401, {}));
}

function tokens({ refresh = true } = {}) {
  storage.clear();
  expiredEvents.length = 0;
  storage.set(keys.ACCESS_TOKEN, 'expired-access');
  if (refresh) storage.set(keys.REFRESH_TOKEN, 'valid-refresh');
}

test('concurrent 401 requests share one refresh and all retry with the new token', { timeout: 5000 }, async () => {
  tokens();
  let refreshCalls = 0;
  axios.defaults.adapter = async (config) => {
    refreshCalls++;
    await new Promise((resolve) => setTimeout(resolve, 25));
    return response(config, 200, { success: true, data: { accessToken: 'new-access', refreshToken: 'new-refresh' } });
  };
  client.defaults.adapter = async (config) => {
    if (AxiosHeaders.from(config.headers).get('Authorization') !== 'Bearer new-access') throw unauthorized(config);
    return response(config, 200, { success: true, data: config.url });
  };
  const results = await Promise.all(['/trips/one', '/trips/two', '/trips/three'].map((url) => client.get(url)));
  assert.equal(refreshCalls, 1);
  assert.equal(results.length, 3);
  assert.equal(storage.get(keys.REFRESH_TOKEN), 'new-refresh');
});

test('a missing refresh token expires the session without blocking a later login', { timeout: 5000 }, async () => {
  tokens({ refresh: false });
  client.defaults.adapter = async (config) => { throw unauthorized(config); };
  await assert.rejects(client.get('/trips/one'));
  assert.deepEqual(expiredEvents, ['vigo:auth:expired']);
  assert.equal(storage.has(keys.ACCESS_TOKEN), false);

  tokens();
  let refreshCalls = 0;
  axios.defaults.adapter = async (config) => {
    refreshCalls++;
    return response(config, 200, { success: true, data: { accessToken: 'new-access' } });
  };
  client.defaults.adapter = async (config) => {
    if (AxiosHeaders.from(config.headers).get('Authorization') !== 'Bearer new-access') throw unauthorized(config);
    return response(config, 200, { success: true });
  };
  await client.get('/trips/two');
  assert.equal(refreshCalls, 1);
});

test('failed refresh rejects the whole queue and clears credentials', { timeout: 5000 }, async () => {
  tokens();
  axios.defaults.adapter = async (config) => {
    await new Promise((resolve) => setTimeout(resolve, 25));
    throw unauthorized(config);
  };
  client.defaults.adapter = async (config) => { throw unauthorized(config); };
  const results = await Promise.allSettled(['/trips/one', '/trips/two', '/trips/three'].map((url) => client.get(url)));
  assert.equal(results.every((result) => result.status === 'rejected'), true);
  assert.equal(storage.has(keys.ACCESS_TOKEN), false);
  assert.equal(storage.has(keys.REFRESH_TOKEN), false);
  assert.deepEqual(expiredEvents, ['vigo:auth:expired']);
});

test('replayed requests that remain unauthorized do not start a refresh loop', { timeout: 5000 }, async () => {
  tokens();
  let refreshCalls = 0;
  axios.defaults.adapter = async (config) => {
    refreshCalls++;
    await new Promise((resolve) => setTimeout(resolve, 25));
    return response(config, 200, { success: true, data: { accessToken: 'new-access' } });
  };
  client.defaults.adapter = async (config) => { throw unauthorized(config); };
  const results = await Promise.allSettled(['/trips/one', '/trips/two'].map((url) => client.get(url)));
  assert.equal(results.every((result) => result.status === 'rejected'), true);
  assert.equal(refreshCalls, 1);
});

test('public authentication failures never trigger refresh', async () => {
  tokens();
  let refreshCalls = 0;
  axios.defaults.adapter = async (config) => { refreshCalls++; throw unauthorized(config); };
  client.defaults.adapter = async (config) => { throw unauthorized(config); };
  for (const path of ['login', 'register', 'forgot-password', 'reset-password', 'verify-email', 'resend-verification']) {
    await assert.rejects(client.post(`/auth/${path}`, {}));
  }
  assert.equal(refreshCalls, 0);
});
