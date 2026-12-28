import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';
import { createHash } from 'node:crypto';

export const root = process.cwd();
export const local = existsSync('.env.e2e.local') ? parseEnv(readFileSync('.env.e2e.local', 'utf8')) : {};
export const output = resolve(process.env.PERF_OUTPUT || '.qa.local/lighthouse-2026-12-28');
export const origin = process.env.PERF_ORIGIN || 'http://localhost:4173';
export const apiOrigin = (local.E2E_API_URL || 'http://localhost:8080/api').replace(/\/$/, '');
mkdirSync(join(output, 'private'), { recursive: true });
export const json = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
export const save = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2));
export const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
export const delay = ms => new Promise(resolveDelay => setTimeout(resolveDelay, ms));

export async function session(role) {
  const path = join(output, 'private', `${role}.session.json`);
  let current = existsSync(path) ? json(path) : undefined;
  if (current) {
    const expires = JSON.parse(Buffer.from(current.accessToken.split('.')[1], 'base64url').toString()).exp * 1000;
    if (expires > Date.now() + 180_000) return current;
    const refreshed = await fetch(`${apiOrigin}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: current.refreshToken }), signal: AbortSignal.timeout(30_000) });
    if (refreshed.ok) { current = (await refreshed.json()).data; save(path, current); return current; }
  }
  const prefix = `E2E_${role.toUpperCase()}`;
  if (!local[`${prefix}_EMAIL`] || !local[`${prefix}_PASSWORD`]) throw new Error(`Missing credentials for ${role}`);
  const response = await fetch(`${apiOrigin}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'ViGo-Lighthouse-Local-Audit' }, body: JSON.stringify({ email: local[`${prefix}_EMAIL`], password: local[`${prefix}_PASSWORD`] }), signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Login ${role}: HTTP ${response.status}`);
  current = (await response.json()).data;
  if (!current?.accessToken || !current?.user?.id) throw new Error(`Invalid login for ${role}`);
  save(path, current); return current;
}

export async function api(role, method, path, body, expected) {
  const current = role ? await session(role) : undefined;
  const response = await fetch(apiOrigin + path, { method, headers: { ...(current ? { Authorization: `Bearer ${current.accessToken}` } : {}), ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(method === 'POST' && /vote-options/.test(path) ? { 'Idempotency-Key': crypto.randomUUID() } : {}) }, ...(body === undefined ? {} : { body: body instanceof FormData ? body : JSON.stringify(body) }), signal: AbortSignal.timeout(120_000) });
  if (expected && !(Array.isArray(expected) ? expected : [expected]).includes(response.status)) throw new Error(`${method} ${path}: HTTP ${response.status}, expected ${expected}`);
  if (!response.ok) throw new Error(`${method} ${path}: HTTP ${response.status}`);
  if (response.status === 204) return null;
  const text = await response.text();
  return !text ? null : response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text;
}

export async function dependencies() {
  const candidates = [process.env.PERF_MODULE_ROOT, resolve('node_modules')].filter(Boolean);
  const cache = join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  if (existsSync(cache)) for (const entry of readdirSync(cache)) candidates.push(join(cache, entry, 'node_modules'));
  const modules = candidates.find(path => existsSync(join(path, 'lighthouse', 'package.json')) && existsSync(join(path, 'puppeteer-core', 'package.json')));
  if (!modules) throw new Error('Lighthouse and puppeteer-core are missing. Set PERF_MODULE_ROOT to their node_modules directory.');
  const require = createRequire(join(modules, 'lighthouse', 'package.json'));
  const lighthouse = await import(pathToFileURL(require.resolve('lighthouse')).href);
  const puppeteer = await import(pathToFileURL(require.resolve('puppeteer-core')).href);
  return { lighthouse, puppeteer: puppeteer.default, version: json(join(modules, 'lighthouse', 'package.json')).version, modules };
}

export async function openBrowser(puppeteer, profile) {
  return puppeteer.launch({ executablePath: process.env.PERF_CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, userDataDir: profile, args: ['--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-default-apps'] });
}

export async function injectAuth(page, role) {
  if (!role) return;
  const current = await session(role);
  await page.evaluateOnNewDocument(({ expectedOrigin, accessToken, refreshToken, user }) => {
    if (location.origin !== expectedOrigin) return;
    localStorage.setItem('vigo_access_token', accessToken);
    localStorage.setItem('vigo_refresh_token', refreshToken);
    localStorage.setItem('vigo_user_info', JSON.stringify(user));
  }, { expectedOrigin: origin, accessToken: current.accessToken, refreshToken: current.refreshToken, user: current.user });
}
