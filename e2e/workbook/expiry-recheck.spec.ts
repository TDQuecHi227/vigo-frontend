import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { BookContext, PrerequisiteError } from './context';
import { apiURL, type TestSession } from '../support/session';
import { credentials, e2eEnv } from '../support/env';

test('VIGO-SSE-011', { annotation: [{ type: 'workbook-case', description: 'VIGO-SSE-011' }, { type: 'test-level', description: 'Chrome + token backend thật chờ hết hạn tự nhiên + SSE thật' }] }, async ({ request, browser }) => {
  test.setTimeout(1_050_000);
  const c = new BookContext('VIGO-SSE-011', request, browser);
  let cleanupError: unknown;
  try {
    const login = await request.post(apiURL('/auth/login'), { data: credentials('member') });
    expect(login.status()).toBe(200);
    const session = (await login.json()).data as TestSession; c.sessions.push(session);
    const expiry = JSON.parse(Buffer.from(session.accessToken.split('.')[1], 'base64url').toString()).exp * 1000;
    if (expiry - Date.now() > 930_000) c.block('TTL access token vượt cửa sổ quan sát 15 phút của lần kiểm thử này.');
    const trip = await c.newTrip({ join: true }); const item = await c.item(trip);
    c.note(`Token thật nhận lúc ${new Date().toISOString()}, hết hạn ${new Date(expiry).toISOString()}; không đổi token, clock hoặc TTL server.`);
    while (Date.now() < expiry - 25_000) await new Promise(done => setTimeout(done, Math.min(30_000, expiry - 25_000 - Date.now())));
    const context = await browser.newContext({ baseURL: e2eEnv.baseURL, storageState: { cookies: [], origins: [{ origin: new URL(e2eEnv.baseURL).origin, localStorage: [
      { name: 'vigo_access_token', value: session.accessToken }, { name: 'vigo_refresh_token', value: session.refreshToken }, { name: 'vigo_user_info', value: JSON.stringify(session.user) },
    ] }] } }); c.contexts.push(context);
    const page = await context.newPage(); let opened = 0; let reauthenticated = false;
    page.on('response', response => {
      if (response.url().endsWith(`/trips/${trip.id}/events`) && response.status() === 200) opened++;
      if (response.url().endsWith('/auth/refresh') && response.status() === 200) reauthenticated = true;
    });
    await page.goto(`/trips/${trip.id}`); await expect.poll(() => opened).toBeGreaterThan(0);
    expect(Date.now()).toBeLessThan(expiry);
    await expect(page.locator(`#timeline-item-${item.id}`)).toBeVisible();
    while (Date.now() < expiry + 3_000) await page.waitForTimeout(Math.min(5_000, expiry + 3_000 - Date.now()));
    const expired = await request.get(apiURL(`/trips/${trip.id}/events`), { headers: { Authorization: `Bearer ${session.accessToken}` } });
    c.note(`Sau hạn tự nhiên: mở SSE mới bằng token cũ HTTP ${expired.status()}.`); expect(expired.status()).toBe(401);
    // A normal reload forces a new authenticated SSE handshake after token expiry.
    await page.reload(); await expect.poll(() => opened).toBeGreaterThan(1);
    expect(await page.evaluate(() => localStorage.getItem('vigo_access_token'))).not.toBe(session.accessToken);
    expect(reauthenticated).toBe(true);
    const marker = `${c.tag}_after_expiry`;
    await c.json('organizer', 'PATCH', `/trips/${trip.id}/itinerary/items/${item.id}`, { title: marker, expectedVersion: item.version });
    await expect(page.getByText(marker, { exact: true })).toHaveCount(1);
    c.note('Chrome mở SSE trước hạn, giữ qua hạn thật; token cũ mở lại bị 401. UI refresh thành công rồi mở SSE mới và nhận đúng một cập nhật của chuyến được phép.');
  } catch (error) {
    if (error instanceof PrerequisiteError) test.skip(true, error.message);
    test.info().annotations.push({ type: 'handler-failed', description: String(error) }); throw error;
  } finally {
    test.info().annotations.push({ type: 'observation', description: c.notes.join('\n') });
    const page = c.contexts.flatMap(context => context.pages()).filter(p => !p.isClosed()).at(-1);
    if (page) { const directory = resolve(process.env.E2E_WORKBOOK_RUN_DIR!, 'evidence'); mkdirSync(directory, { recursive: true }); const path = resolve(directory, 'VIGO-SSE-011.png'); await page.screenshot({ path }).then(() => test.info().attach('case-screenshot', { path, contentType: 'image/png' })).catch(() => undefined); }
    try { await c.cleanup(); } catch (error) { test.info().annotations.push({ type: 'cleanup-failed', description: String(error) }); cleanupError=error; }
  }
  if(cleanupError)throw cleanupError;
});
