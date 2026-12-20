import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { expect, type APIRequestContext, type APIResponse, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { authStatePath, credentials, e2eEnv, sessionPath, type TestRole } from '../support/env';
import { apiURL, readSession, referenceTrip, type TestSession } from '../support/session';
import { fixtureDatabase } from './database';

export interface Trip { id: string; name: string; destination: string; startDate: string; endDate: string; collaborationVersion: number }
export interface Item { id: string; title: string; version: number; startTime: string; endTime: string; placeId?: string }
export interface Day { id: string; date: string; items: Item[] }
export interface Member { userId: string; role: string; id: string; displayName?: string }
export interface Expense { id: string; amount: number; shares: Array<{ memberId: string; amount: number }>; description: string }
export interface Balance { totalSpent: number; members: Array<{ userId: string; netBalance: number }>; suggestedTransfers: Array<{ fromUserId: string; toUserId: string; amount: number }> }
export interface Settlement { id: string; amount: number; status: string }
export class PrerequisiteError extends Error {}
export type Handler = (context: BookContext) => Promise<void>;

function storeSession(role: TestRole, session: TestSession) {
  writeFileSync(sessionPath(role), JSON.stringify(session), { mode: 0o600 });
  writeFileSync(authStatePath(role), JSON.stringify({ cookies: [], origins: [{ origin: new URL(e2eEnv.baseURL).origin, localStorage: [
    { name: 'vigo_access_token', value: session.accessToken }, { name: 'vigo_refresh_token', value: session.refreshToken }, { name: 'vigo_user_info', value: JSON.stringify(session.user) },
  ] }] }), { mode: 0o600 });
}

export async function freshSession(request: APIRequestContext, role: TestRole) {
  let session = readSession(role);
  const expires = JSON.parse(Buffer.from(session.accessToken.split('.')[1], 'base64url').toString()).exp * 1000;
  if (expires <= Date.now() + 90_000) {
    const response = await request.post(apiURL('/auth/refresh'), { data: { refreshToken: session.refreshToken } });
    expect(response.status(), `Refresh fixture session for ${role}`).toBe(200);
    session = (await response.json()).data;
    storeSession(role, session);
  }
  return session;
}

export class BookContext {
  readonly notes: string[] = [];
  readonly trips: Trip[] = [];
  readonly sessions: TestSession[] = [];
  readonly contexts: BrowserContext[] = [];
  readonly pageErrors: string[] = [];
  readonly owners = new Map<string, TestRole>();
  readonly cleanupTasks: Array<() => Promise<void>> = [];
  readonly tag: string;
  constructor(readonly id: string, readonly request: APIRequestContext, readonly browser: Browser) { this.tag = `E2E_${id}_${randomUUID().slice(0, 8)}`; }
  note(message: string) { this.notes.push(message); }
  block(reason: string): never { throw new PrerequisiteError(reason); }
  user(role: TestRole) { return readSession(role).user.id; }
  async raw(role: TestRole, method: string, path: string, data?: unknown): Promise<APIResponse> {
    const session = await freshSession(this.request, role);
    const idempotent = method === 'POST' && /\/(vote-options|votes)(\?|$)|\/votes\/[a-f0-9]+\/(close|reopen|cancel|confirm)$/.test(path);
    const response = await this.request.fetch(apiURL(path), { method, headers: { Authorization: `Bearer ${session.accessToken}`, ...(idempotent ? { 'Idempotency-Key': randomUUID() } : {}) }, ...(data === undefined ? {} : { data }) });
    this.note(`${method} ${path.split('?')[0]} -> ${response.status()}`);
    return response;
  }
  async admin() {
    const local = existsSync('.env.e2e.local') ? parseEnv(readFileSync('.env.e2e.local', 'utf8')) : {};
    const email = local.E2E_ADMIN_EMAIL || process.env.E2E_ADMIN_EMAIL;
    const password = local.E2E_ADMIN_PASSWORD || process.env.E2E_ADMIN_PASSWORD;
    if (!email || !password) this.block('Chưa có tài khoản Admin test trong .env.e2e.local.');
    const response = await this.request.post(apiURL('/auth/login'), { data: { email, password }, headers: { 'User-Agent': 'ViGo-Workbook-Admin' } });
    if (!response.ok()) this.block(`Tài khoản Admin cấu hình chưa đăng nhập được (HTTP ${response.status()}).`);
    const session = (await response.json()).data as TestSession; this.sessions.push(session);
    if (session.user.systemRole !== 'ADMIN') this.block('Tài khoản được cung cấp chưa có systemRole ADMIN.');
    return session;
  }
  async json<T>(role: TestRole, method: string, path: string, data?: unknown, status = 200): Promise<T> {
    const response = await this.raw(role, method, path, data);
    expect(response.status(), `${method} ${path}`).toBe(status);
    return await response.json() as T;
  }
  async page(role: TestRole = 'organizer', viewport?: { width: number; height: number }): Promise<Page> {
    await freshSession(this.request, role);
    const context = await this.browser.newContext({ baseURL: e2eEnv.baseURL, storageState: authStatePath(role), ...(viewport ? { viewport } : {}) });
    this.contexts.push(context);
    const page = await context.newPage();
    page.on('pageerror', error => this.pageErrors.push(error.message));
    await page.bringToFront();
    return page;
  }
  async anonymousPage() {
    const context = await this.browser.newContext({ baseURL: e2eEnv.baseURL });
    this.contexts.push(context);
    const page = await context.newPage();
    page.on('pageerror', error => this.pageErrors.push(error.message));
    return page;
  }
  async loginUI(role: TestRole = 'organizer', page?: Page, email?: string) {
    const current = page || await this.anonymousPage();
    if (new URL(current.url() === 'about:blank' ? e2eEnv.baseURL : current.url()).pathname !== '/login') await current.goto('/login');
    await current.getByLabel('Email', { exact: true }).fill(email || credentials(role).email);
    await current.getByLabel('Mật khẩu', { exact: true }).fill(credentials(role).password);
    const result = current.waitForResponse((response) => response.url().endsWith('/auth/login') && response.request().method() === 'POST');
    await current.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    const response = await result;
    expect(response.status()).toBe(200);
    const session = (await response.json()).data as TestSession;
    this.sessions.push(session);
    await expect(current).toHaveURL(/\/home$/);
    return { page: current, session };
  }
  async newTrip(options: { join?: boolean; viewer?: boolean; name?: string; days?: number; owner?: TestRole } = {}) {
    const start = new Date(); start.setUTCDate(start.getUTCDate() + 7); start.setUTCHours(0, 0, 0, 0);
    const end = new Date(start); end.setUTCDate(end.getUTCDate() + (options.days || 3) - 1);
    const trip = await this.json<Trip>(options.owner || 'organizer', 'POST', '/trips', { name: options.name || `${this.tag}_${this.trips.length}`, destination: 'Đà Lạt', latitude: 11.9404, longitude: 108.4583, startDate: start.toISOString(), endDate: end.toISOString(), estimatedBudget: 2_000_000 }, 201);
    this.ownTrip(trip, options.owner);
    if (options.join) { await this.join(trip, 'member', 'MEMBER'); await this.join(trip, 'viewer', options.viewer ? 'VIEWER' : 'MEMBER'); }
    return trip;
  }
  ownTrip(trip: Trip, owner: TestRole = 'organizer') {
    expect(Boolean(trip.id && trip.id !== referenceTrip().id && trip.name.startsWith('E2E_')), 'Only newly-created E2E trips may be changed or deleted').toBe(true);
    this.trips.push(trip);
    this.owners.set(trip.id, owner);
    mkdirSync('.qa.local/workbook-run', { recursive: true });
    const file = '.qa.local/workbook-run/owned-trips.json';
    const registry = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
    registry[trip.id] = { name: trip.name, caseId: this.id, ownerId: this.user(owner) };
    mkdirSync('.qa.local/workbook-run/owned-trip-receipts', { recursive: true });
    writeFileSync(`.qa.local/workbook-run/owned-trip-receipts/${trip.id}.json`, JSON.stringify(registry[trip.id], null, 2));
    writeFileSync(file, JSON.stringify(registry, null, 2));
  }
  async invitation(trip: Trip, role: 'MEMBER' | 'VIEWER' = 'MEMBER') {
    const result = await this.json<{ invitationUrl: string }>('organizer', 'POST', `/trips/${trip.id}/invitations`, { type: 'LINK', role }, 201);
    const url = new URL(result.invitationUrl);
    return new URLSearchParams(url.hash.replace(/^#/, '')).get('token') || url.searchParams.get('token') || decodeURIComponent(url.pathname.split('/').at(-1)!);
  }
  async join(trip: Trip, user: TestRole, role: 'MEMBER' | 'VIEWER' = 'MEMBER') {
    const token = await this.invitation(trip, role);
    return this.json<{ member: Member }>(user, 'POST', '/trip-invitations/accept', { token });
  }
  async days(trip: Trip) { return (await this.json<{ days: Day[] }>('organizer', 'GET', `/trips/${trip.id}/itinerary`)).days; }
  async item(trip: Trip, title = `${this.tag}_activity`, dayIndex = 0) {
    const day = (await this.days(trip))[dayIndex];
    return this.json<Item>('organizer', 'POST', `/trips/${trip.id}/itinerary/days/${day.id}/items`, { title, startTime: '09:00', endTime: '10:00', note: 'E2E isolated fixture' }, 201);
  }
  async removeItem(trip: Trip, item: Item, role: TestRole = 'organizer') {
    const preview = await this.json<{ previewToken: string }>(role, 'POST', `/trips/${trip.id}/itinerary/items/${item.id}/deletion-preview`);
    return this.raw(role, 'DELETE', `/trips/${trip.id}/itinerary/items/${item.id}?previewToken=${encodeURIComponent(preview.previewToken)}`);
  }
  async expense(trip: Trip, amount = 300_000, payer: TestRole = 'organizer', participants: TestRole[] = ['organizer', 'member', 'viewer']) {
    return this.json<Expense>('organizer', 'POST', `/trips/${trip.id}/expenses`, { description: `${this.tag}_expense`, amount, payerId: this.user(payer), splitMethod: 'EQUAL', participantIds: participants.map((role) => this.user(role)), category: 'FOOD' }, 201);
  }
  async balances(trip: Trip) { return this.json<Balance>('organizer', 'GET', `/trips/${trip.id}/balances`); }
  async showTrip(trip: Trip, role: TestRole = 'organizer') {
    const page = await this.page(role); await page.goto(`/trips/${trip.id}`);
    await expect(page.getByRole('banner').getByText(trip.name, { exact: true })).toBeVisible();
    await expect(page.locator('[data-day-id]').first()).toBeAttached();
    return page;
  }
  async cleanup() {
    for (const context of this.contexts) await context.close();
    const errors: string[] = [];
    for (const trip of [...this.trips].reverse()) {
      try {
        const owner = this.owners.get(trip.id) || 'organizer';
        const response = await this.raw(owner, 'GET', `/trips/${trip.id}`);
        if (response.status() === 404 || response.status() === 403) {
          // Deleting a trip can return 403 to a former member: verify it is absent from the owner's list.
          const list = await this.json<{ content: Trip[] }>(owner, 'GET', '/trips?page=0&size=100');
          expect(list.content.some((item) => item.id === trip.id)).toBe(false);
          await fixtureDatabase('cleanup', trip.id);
          continue;
        }
        expect(response.status()).toBe(200);
        const current = await response.json() as Trip;
        expect(current.id === trip.id && current.name.startsWith('E2E_') && current.id !== referenceTrip().id).toBe(true);
        const itinerary = await this.json<{ days: Day[] }>(owner, 'GET', `/trips/${trip.id}/itinerary`);
        for (const day of itinerary.days) for (const item of day.items) {
          const photos = await this.raw(owner, 'GET', `/trips/${trip.id}/itinerary/items/${item.id}/photos`);
          if (photos.ok()) for (const photo of await photos.json() as Array<{ id: string }>) {
            expect((await this.raw(owner, 'DELETE', `/trips/${trip.id}/itinerary/items/${item.id}/photos/${photo.id}`)).ok()).toBe(true);
          }
        }
        const removed = await this.raw(owner, 'DELETE', `/trips/${trip.id}`);
        expect(removed.ok()).toBe(true);
        await fixtureDatabase('cleanup', trip.id);
      } catch { errors.push(trip.id); }
    }
    for (const cleanup of this.cleanupTasks.reverse()) { try { await cleanup(); } catch { errors.push('owned-resource'); } }
    for (const session of this.sessions) await this.request.post(apiURL('/auth/logout'), { headers: { Authorization: `Bearer ${session.accessToken}` } });
    expect(errors, 'Could not clean up some E2E-only fixture IDs').toEqual([]);
  }
}
