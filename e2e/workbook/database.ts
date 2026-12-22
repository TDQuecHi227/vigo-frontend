import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { referenceTrip } from '../support/session';

const execute = promisify(execFile);
export async function fixtureDatabase(mode: 'ping' | 'inspect' | 'cleanup' | 'seed-food' | 'clear-anchor' | 'expire-invites', tripId = '') {
  const result = await execute(process.execPath, [resolve('e2e/tools/mongo-fixture.mjs'), mode, tripId, mode === 'ping' ? '' : referenceTrip().id], { timeout: 35_000, windowsHide: true });
  const data = JSON.parse(result.stdout.trim()) as { ok: boolean; counts?: Record<string, number>; snapshot?: { trip: Record<string, unknown>; expenses: Array<Record<string, unknown>>; reportLogs: Array<Record<string, unknown>> } };
  if (!data.ok) throw new Error('Could not inspect or clean the owned database fixture.');
  return data;
}
