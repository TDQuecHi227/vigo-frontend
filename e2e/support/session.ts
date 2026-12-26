import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import type { APIRequestContext, Browser, BrowserContext } from '@playwright/test';
import { authStatePath, e2eEnv, manifestPath, sessionPath, type TestRole } from './env';

export interface TestSession {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
  user: { id: string; email: string; displayName: string; systemRole: string };
}

export interface ReferenceTrip {
  id: string;
  name: string;
  roles: Record<TestRole, string>;
  itineraryItemIds: string[];
  itineraryItems: Array<{ id: string; title: string }>;
}

export function readSession(role: TestRole): TestSession {
  return JSON.parse(readFileSync(sessionPath(role), 'utf8'));
}
export function referenceTrip(): ReferenceTrip {
  return JSON.parse(readFileSync(manifestPath, 'utf8'));
}
export function authHeaders(role: TestRole) {
  return { Authorization: `Bearer ${readSession(role).accessToken}` };
}
export function apiURL(path: string) { return `${e2eEnv.apiURL}${path}`; }

export async function withRoleContext<T>(browser: Browser, role: TestRole, run: (context: BrowserContext) => Promise<T>) {
  const context = await browser.newContext({ baseURL: e2eEnv.baseURL, storageState: authStatePath(role) });
  try { return await run(context); } finally { await context.close(); }
}

export async function logoutTestSession(request: APIRequestContext, role: TestRole) {
  // Revoke only the session created by setup; never logout-all or revoke a user's other sessions.
  const result = await request.post(apiURL('/auth/logout'), { headers: authHeaders(role) });
  if (result.ok()) return true;
  if (result.status() !== 401) return false;
  const refreshed = await request.post(apiURL('/auth/refresh'), { data: { refreshToken: readSession(role).refreshToken } });
  if (refreshed.status() === 401) return true;
  if (!refreshed.ok()) return false;
  const session = (await refreshed.json()).data as TestSession;
  writeFileSync(sessionPath(role), JSON.stringify(session), { mode: 0o600 });
  return (await request.post(apiURL('/auth/logout'), { headers: { Authorization: `Bearer ${session.accessToken}` } })).ok();
}

export async function referenceFingerprint(request: APIRequestContext) {
  const trip = referenceTrip();
  const records: unknown[] = [];
  for (const suffix of ['', '/members', '/itinerary', '/expenses', '/settlements']) {
    const response = await request.get(apiURL(`/trips/${trip.id}${suffix}`), { headers: authHeaders('organizer') });
    if (!response.ok()) throw new Error(`Cannot verify reference data: ${suffix || 'trip'} returned ${response.status()}`);
    records.push(await response.json());
  }
  return createHash('sha256').update(JSON.stringify(records)).digest('hex');
}
