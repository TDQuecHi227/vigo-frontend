import { existsSync, readFileSync, unlinkSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { authStatePath, fingerprintPath, roles, sessionPath } from './support/env';
import { logoutTestSession, referenceFingerprint } from './support/session';

test('Revoke only test-created sessions and remove their local token files', async ({ request }) => {
  let referenceError: unknown;
  try {
    if (existsSync(fingerprintPath)) {
      expect(await referenceFingerprint(request), 'Reference trip data changed during the run; inspect test actions or concurrent edits').toBe(readFileSync(fingerprintPath, 'utf8'));
      console.log('Reference trip, membership, itinerary and finance snapshot unchanged.');
    }
  } catch (error) { referenceError = error; }
  const failed: string[] = [];
  for (const role of roles) {
    if (!existsSync(sessionPath(role))) continue;
    try {
      if (!await logoutTestSession(request, role)) { failed.push(role); continue; }
      for (const file of [authStatePath(role), sessionPath(role)]) if (existsSync(file)) unlinkSync(file);
    } catch { failed.push(role); }
  }
  if (referenceError) throw referenceError;
  expect(failed, 'Could not revoke some test sessions; their ignored local files are retained for cleanup').toEqual([]);
});
