import { test, expect } from '@playwright/test';
import { roles } from '../support/env';
import { apiURL, authHeaders, readSession, referenceTrip } from '../support/session';

for (const role of roles) {
  test(`${role} | trip, membership and itinerary are readable with the expected account`, async ({ request }) => {
    const trip = referenceTrip();
    const headers = authHeaders(role);
    const me = await request.get(apiURL('/auth/me'), { headers });
    expect(me.status()).toBe(200);
    expect((await me.json()).data.id === readSession(role).user.id).toBe(true);
    const detail = await request.get(apiURL(`/trips/${trip.id}`), { headers });
    expect(detail.status()).toBe(200);
    expect((await detail.json()).id).toBe(trip.id);
    const members = await request.get(apiURL(`/trips/${trip.id}/members`), { headers });
    expect(members.status()).toBe(200);
    const membership = (await members.json()).find((item: { userId: string }) => item.userId === readSession(role).user.id);
    expect(membership?.role).toBe(role.toUpperCase());
    const itinerary = await request.get(apiURL(`/trips/${trip.id}/itinerary`), { headers });
    expect(itinerary.status()).toBe(200);
  });

  test(`${role} | notifications and trip activity logs return valid read responses`, async ({ request }) => {
    const trip = referenceTrip();
    const headers = authHeaders(role);
    for (const path of ['/notifications?page=0&size=20', `/trips/${trip.id}/activity-logs?page=0&size=20`]) {
      const response = await request.get(apiURL(path), { headers });
      expect(response.status(), `Read endpoint failed: ${path}`).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.content)).toBe(true);
      expect(typeof data.page?.totalElements).toBe('number');
    }
    const count = await request.get(apiURL('/notifications/unread-count'), { headers });
    expect(count.status()).toBe(200);
    expect((await count.json()).count).toBeGreaterThanOrEqual(0);
  });

  test(`${role} | activity albums and financial data can be read without modifying the trip`, async ({ request }) => {
    const trip = referenceTrip();
    const headers = authHeaders(role);
    for (const path of [`/trips/${trip.id}/expenses`, `/trips/${trip.id}/settlements`, `/trips/${trip.id}/balances`]) {
      const response = await request.get(apiURL(path), { headers });
      expect(response.status(), `Read endpoint failed: ${path}`).toBe(200);
    }
    test.skip(!trip.itineraryItemIds.length, 'No itinerary activity exists in the reference trip for album checks.');
    const response = await request.get(apiURL(`/trips/${trip.id}/itinerary/items/${trip.itineraryItemIds[0]}/photos`), { headers });
    expect(response.status()).toBe(200);
    expect(Array.isArray(await response.json())).toBe(true);
  });
}

test('VIGO-AUTH-025 | compare a valid authenticated request with an anonymous request', async ({ request }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-AUTH-025|full' });
  const valid = await request.get(apiURL('/auth/me'), { headers: authHeaders('organizer') });
  expect(valid.status()).toBe(200);
  const anonymous = await request.get(apiURL('/auth/me'));
  expect(anonymous.status()).toBe(401);
  expect(/accessToken|refreshToken|displayName|stackTrace/i.test(await anonymous.text())).toBe(false);
});
