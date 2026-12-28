import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { api, apiOrigin, json, local, output, save, session } from './common.mjs';

const manifest = json(join(output, 'fixtures.json'));
const result = { startedAt: new Date().toISOString(), deletedPhotos: [], deletedTrips: [], deletedTemplates: [], logoutRequests: [], errors: [] };
const ownedTrip = manifest.owned.find(record => record.type === 'trip');
if (!ownedTrip || ownedTrip.id !== manifest.trip.id || ownedTrip.id === local.E2E_REFERENCE_TRIP_ID || !manifest.trip.name.startsWith(manifest.prefix) || !manifest.prefix.startsWith('E2E_LIGHTHOUSE_')) throw new Error('Fixture ownership guard rejected cleanup.');
const current = await api('organizer', 'GET', `/trips/${ownedTrip.id}`);
if (current.name !== manifest.trip.name) throw new Error('Audit trip was renamed; preserve it for review.');
for (const photo of manifest.photos) {
  try { await api('organizer', 'DELETE', `/trips/${ownedTrip.id}/itinerary/items/${manifest.items[0].id}/photos/${photo.id}`); result.deletedPhotos.push(photo.id); }
  catch (error) { result.errors.push({ type: 'photo', id: photo.id, error: error.message }); }
}
if (!result.errors.length) {
  try {
    await api('organizer', 'DELETE', `/trips/${ownedTrip.id}`);
    const list = await api('organizer', 'GET', '/trips?page=0&size=100');
    if (list.content.some(trip => trip.id === ownedTrip.id)) throw new Error('Deleted trip remains in owner list.');
    result.deletedTrips.push(ownedTrip.id);
  } catch (error) { result.errors.push({ type: 'trip', error: error.message }); }
}
for (const template of manifest.owned.filter(record => record.type === 'template')) {
  try {
    const current = await api('admin', 'GET', `/admin/itinerary-templates/${template.id}`);
    if (!current.name.startsWith(manifest.prefix)) throw new Error('Template ownership check failed.');
    await api('admin', 'DELETE', `/admin/itinerary-templates/${template.id}`); result.deletedTemplates.push(template.id);
  } catch (error) { result.errors.push({ type: 'template', error: error.message }); }
}
for (const role of ['organizer', 'member', 'admin']) {
  const path = join(output, 'private', `${role}.session.json`);
  if (!existsSync(path)) continue;
  try {
    const current = await session(role);
    const response = await fetch(apiOrigin + '/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${current.accessToken}` }, signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`Logout request returned HTTP ${response.status}`);
    result.logoutRequests.push({ role, status: response.status });
  } catch { result.errors.push({ type: 'session', role }); }
}
result.completedAt = new Date().toISOString(); result.complete = result.errors.length === 0;
save(join(output, 'cleanup.json'), result); console.log(JSON.stringify({ complete: result.complete, photos: result.deletedPhotos.length, trips: result.deletedTrips.length, errors: result.errors.length }));
if (result.errors.length) process.exitCode = 1;
