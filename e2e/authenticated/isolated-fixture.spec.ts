import { test, expect } from '../support/fixtures';
import { apiURL, authHeaders, readSession } from '../support/session';

test('VIGO-TRIP-001 (partial) | isolated API fixture creates a fresh trip and cleans up only its own data', async ({ request, scratchTrip }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-TRIP-001|partial' });
  const response = await request.get(apiURL(`/trips/${scratchTrip.id}/members`), { headers: authHeaders('organizer') });
  expect(response.status()).toBe(200);
  const members = await response.json();
  expect(members.length).toBe(1);
  expect(members[0].userId === readSession('organizer').user.id).toBe(true);
  expect(members[0].role).toBe('ORGANIZER');
});
