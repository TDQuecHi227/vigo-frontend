import { randomUUID } from 'node:crypto';
import { test as base, expect } from '@playwright/test';
import { e2eEnv } from './env';
import { apiURL, authHeaders, referenceTrip } from './session';

interface ScratchTrip { id: string; name: string; startDate: string; endDate: string }

export const test = base.extend<{ scratchTrip: ScratchTrip }>({
  scratchTrip: async ({ request }, runFixture) => {
    base.skip(!e2eEnv.fixtureWrites, 'Fixture writes are disabled. Select a test database before enabling E2E_ALLOW_FIXTURE_WRITES.');
    const name = `E2E_${randomUUID()}`;
    const start = new Date();
    start.setUTCDate(start.getUTCDate() + 7);
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 2);
    const data = { name, destination: 'Đà Lạt', startDate: start.toISOString(), endDate: end.toISOString(), estimatedBudget: 2_000_000 };
    const headers = authHeaders('organizer');
    const created = await request.post(apiURL('/trips'), { headers, data });
    expect(created.status()).toBe(201);
    const trip = await created.json() as ScratchTrip;
    expect(Boolean(trip.id && trip.id !== referenceTrip().id)).toBe(true);
    try {
      expect(trip.name).toBe(name);
      await runFixture(trip);
    } finally {
      // Delete only the ID returned by this fixture's POST, never the reference trip.
      const check = await request.get(apiURL(`/trips/${trip.id}`), { headers });
      if (check.ok()) {
        const current = await check.json();
        expect(current.id === trip.id && current.name.startsWith('E2E_')).toBe(true);
        const removed = await request.delete(apiURL(`/trips/${trip.id}`), { headers });
        expect(removed.ok()).toBe(true);
      } else expect(check.status()).toBe(404);
    }
  },
});
export { expect } from '@playwright/test';
