import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const localFile = resolve('.env.e2e.local');
if (existsSync(localFile)) process.loadEnvFile(localFile);

export const e2eEnv = {
  baseURL: (process.env.E2E_BASE_URL || 'http://localhost:5173').replace(/\/$/, ''),
  apiURL: (process.env.E2E_API_URL || 'http://localhost:8080/api').replace(/\/$/, ''),
  tripId: process.env.E2E_REFERENCE_TRIP_ID || '',
  tripName: process.env.E2E_REFERENCE_TRIP_NAME || '',
  fixtureWrites: process.env.E2E_ALLOW_FIXTURE_WRITES === 'true',
};

export const roles = ['organizer', 'member', 'viewer'] as const;
export type TestRole = typeof roles[number];

export function credentials(role: TestRole) {
  const prefix = `E2E_${role.toUpperCase()}`;
  const email = process.env[`${prefix}_EMAIL`];
  const password = process.env[`${prefix}_PASSWORD`];
  if (!email || !password) throw new Error(`Missing local test credentials: ${prefix}_EMAIL / ${prefix}_PASSWORD`);
  return { email, password };
}

export const authDirectory = resolve(process.env.E2E_AUTH_DIR || 'e2e/.auth');
export const authStatePath = (role: TestRole) => resolve(authDirectory, `${role}.storage.json`);
export const sessionPath = (role: TestRole) => resolve(authDirectory, `${role}.session.json`);
export const manifestPath = resolve(authDirectory, 'reference-trip.json');
export const fingerprintPath = resolve(authDirectory, 'reference-before.sha256');
