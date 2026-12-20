import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { authDirectory, authStatePath, credentials, e2eEnv, fingerprintPath, manifestPath, roles, sessionPath } from './support/env';
import { apiURL, authHeaders, readSession, referenceFingerprint, type TestSession } from './support/session';

const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

test('Authenticate test roles and verify the existing reference trip without changing it', async ({ request }) => {
  mkdirSync(authDirectory, { recursive: true });
  for (const file of [manifestPath, fingerprintPath]) if (existsSync(file)) unlinkSync(file);
  for (const role of roles) {
    const response = await request.post(apiURL('/auth/login'), {
      data: credentials(role), headers: { 'User-Agent': `ViGo-Playwright-${role}` },
    });
    expect(response.status(), `Login failed for ${role}; check the local credential file`).toBe(200);
    const body = await response.json();
    const session = body.data as TestSession;
    expect(Boolean(body.success && session?.accessToken && session?.refreshToken && session?.user?.id), `Invalid login response for ${role}`).toBe(true);
    writeFileSync(sessionPath(role), JSON.stringify(session), { mode: 0o600 });
    writeFileSync(authStatePath(role), JSON.stringify({
      cookies: [],
      origins: [{ origin: new URL(e2eEnv.baseURL).origin, localStorage: [
        { name: 'vigo_access_token', value: session.accessToken },
        { name: 'vigo_refresh_token', value: session.refreshToken },
        { name: 'vigo_user_info', value: JSON.stringify(session.user) },
      ] }],
    }), { mode: 0o600 });
    console.log(`Authenticated ${role} (credentials and tokens hidden).`);
  }

  let trip: { id: string; name: string } | undefined;
  if (e2eEnv.tripId) {
    const response = await request.get(apiURL(`/trips/${encodeURIComponent(e2eEnv.tripId)}`), { headers: authHeaders('organizer') });
    expect(response.status()).toBe(200);
    trip = await response.json();
  } else {
    expect(Boolean(e2eEnv.tripName), 'Configure E2E_REFERENCE_TRIP_NAME or E2E_REFERENCE_TRIP_ID').toBe(true);
    const matches: Array<{ id: string; name: string }> = [];
    for (let page = 0; page < 50; page++) {
      const response = await request.get(apiURL('/trips'), { headers: authHeaders('organizer'), params: { page, size: 50 } });
      expect(response.status()).toBe(200);
      const data = await response.json();
      matches.push(...data.content.filter((value: { name: string }) => normalize(value.name) === normalize(e2eEnv.tripName)));
      if (page + 1 >= data.page.totalPages) break;
    }
    expect(matches.length, 'The reference trip name must match exactly one trip; set its ID if needed').toBe(1);
    trip = matches[0];
  }
  if (!trip) throw new Error('Reference trip not found.');

  const membership = await request.get(apiURL(`/trips/${trip.id}/members`), { headers: authHeaders('organizer') });
  expect(membership.status()).toBe(200);
  const members = await membership.json() as Array<{ userId: string; role: string }>;
  const actualRoles = Object.fromEntries(roles.map((role) => [role, members.find((member) => member.userId === readSession(role).user.id)?.role]));
  for (const role of roles) expect(actualRoles[role], `Unexpected trip membership for ${role}`).toBe(role.toUpperCase());

  const itinerary = await request.get(apiURL(`/trips/${trip.id}/itinerary`), { headers: authHeaders('organizer') });
  expect(itinerary.status()).toBe(200);
  const itineraryData = await itinerary.json();
  const days = Array.isArray(itineraryData) ? itineraryData : itineraryData.days;
  const items = (days || []).flatMap((day: { items: Array<{ id: string; title: string }> }) => day.items.map((item) => ({ id: item.id, title: item.title })));
  writeFileSync(manifestPath, JSON.stringify({ id: trip.id, name: trip.name, roles: actualRoles, itineraryItemIds: items.map((item: { id: string }) => item.id), itineraryItems: items }, null, 2));
  writeFileSync(fingerprintPath, await referenceFingerprint(request));
  console.log(`Reference trip verified: ORGANIZER / MEMBER / VIEWER; ${items.length} itinerary items. No trip data changed.`);
});
