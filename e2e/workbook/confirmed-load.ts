import { expect, type Page } from '@playwright/test';
import { apiURL, type TestSession } from '../support/session';
import { e2eEnv } from '../support/env';
import { freshSession, type Handler, type Item } from './context';
import { isolatedUsers } from './isolated-users';
import { realPlace, type Poll } from './votes';

type Received = { eventId: string; itemId?: string; type: string; action: string; receivedAt: number };
type Monitored = Window & { __qaLoad: { connected: boolean; error: string; events: Received[] } };
async function received(page: Page) { return page.evaluate(() => (window as unknown as Monitored).__qaLoad.events); }
export const confirmedLoad: Record<string, Handler> = {
  'VIGO-E2E-018': async c => {
    const users = await isolatedUsers(c, 14); const t = await c.newTrip(); const token = await c.invitation(t); const sessions: TestSession[] = [await freshSession(c.request, 'organizer')];
    for (const user of users) {
      const r = await c.request.post(apiURL('/trip-invitations/accept'), { headers: { Authorization: `Bearer ${user.session.accessToken}` }, data: { token } }); expect(r.status()).toBe(200); sessions.push(user.session);
    }
    expect(await c.json<unknown[]>('organizer', 'GET', `/trips/${t.id}/members`)).toHaveLength(15);
    let item = await c.item(t); const place = await realPlace(c);
    const poll = await c.json<Poll>('organizer', 'POST', `/trips/${t.id}/items/${item.id}/vote-options`, { placeId: place.id, expiresAt: new Date(Date.now() + 3600_000).toISOString() }, 201);
    const pages: Page[] = [];
    for (const session of sessions) {
      const context = await c.browser.newContext({ baseURL: e2eEnv.baseURL }); c.contexts.push(context);
      // Fifteen distinct Chrome contexts avoid the HTTP/1 per-origin connection cap.
      const page = await context.newPage(); await page.route('**/e2e-load-client', route => route.fulfill({ contentType: 'text/html', body: '<title>ViGo E2E SSE client</title><body>Isolated 15-member SSE test</body>' }));
      await page.goto('/e2e-load-client'); pages.push(page);
      await page.evaluate(({ url, token }) => {
        const state = { connected: false, error: '', events: [] as Received[] }; (window as unknown as Monitored).__qaLoad = state;
        void (async () => {
          try {
            const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
            if (!response.ok || !response.body) throw new Error(`SSE HTTP${response.status}`);
            state.connected = true; const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
            while (true) {
              const { done, value } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true });
              const frames = buffer.split(/\r?\n\r?\n/); buffer = frames.pop() || '';
              for (const frame of frames) {
                const data = frame.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).join('\n');
                if (data) try { state.events.push({ ...JSON.parse(data), receivedAt: Date.now() }); } catch { /* heartbeat */ }
              }
            }
          } catch (error) { state.error = error instanceof Error ? error.message : 'SSE error'; }
        })();
      }, { url: new URL(apiURL(`/trips/${t.id}/events`)).pathname, token: session.accessToken });
      try { await expect.poll(() => page.evaluate(() => (window as unknown as Monitored).__qaLoad.connected), { timeout: 15_000 }).toBe(true); }
      catch (error) { c.note(`Client SSE số${pages.length}: ${await page.evaluate(() => (window as unknown as Monitored).__qaLoad.error)}`); throw error; }
    }
    const latencies: number[] = []; const expectedIds = new Set<string>();
    c.note('Đã mở15 kết nối SSE qua Vite proxy cùng origin như ứng dụng, không mock sự kiện.');
    for (let index = 0; index < 3; index++) {
      const started = Date.now(); const title = `${c.tag}_round${index}`;
      item = await c.json<Item>('organizer', 'PATCH', `/trips/${t.id}/itinerary/items/${item.id}`, { title, expectedVersion: item.version });
      await expect.poll(async () => (await received(pages[0])).filter(e => e.itemId === item.id && e.type === 'ITINERARY_UPDATED').length, { timeout: 5_000 }).toBe(index + 1);
      const event = (await received(pages[0])).filter(e => e.itemId === item.id && e.type === 'ITINERARY_UPDATED')[index]; expectedIds.add(event.eventId);
      for (const page of pages) {
        await expect.poll(async () => (await received(page)).filter(e => e.eventId === event.eventId).length, { timeout: 5_000 }).toBe(1);
        const sample = (await received(page)).find(e => e.eventId === event.eventId)!; latencies.push(Math.max(0, sample.receivedAt - started));
      }
    }
    const started = Date.now();
    const response = await c.request.put(apiURL(`/trips/${t.id}/votes/${poll.id}/ballot`), { headers: { Authorization: `Bearer ${users[0].session.accessToken}` }, data: { optionId: poll.options[0].id, expectedVersion: poll.version } }); expect(response.status()).toBe(200);
    await expect.poll(async () => (await received(pages[0])).filter(e => e.type === 'VOTE_UPDATED' && e.action === 'BALLOT_CHANGED').length, { timeout: 5_000 }).toBe(1);
    const voteEvent = (await received(pages[0])).find(e => e.type === 'VOTE_UPDATED' && e.action === 'BALLOT_CHANGED')!; expectedIds.add(voteEvent.eventId);
    for (const page of pages) {
      await expect.poll(async () => (await received(page)).filter(e => e.eventId === voteEvent.eventId).length, { timeout: 5_000 }).toBe(1);
      const events = await received(page); latencies.push(Math.max(0, events.find(e => e.eventId === voteEvent.eventId)!.receivedAt - started));
      expect(events.filter(e => expectedIds.has(e.eventId))).toHaveLength(4);
    }
    expect((await c.days(t))[0].items).toHaveLength(1); expect((await c.days(t))[0].items[0].title).toBe(item.title);
    expect((await c.json<Poll>('organizer', 'GET', `/trips/${t.id}/votes/${poll.id}`)).totalBallots).toBe(1);
    const sorted = [...latencies].sort((a, b) => a - b); const p95 = sorted[Math.ceil(sorted.length * .95) - 1]; const max = sorted.at(-1)!;
    c.note(`15 thành viên, 15 kết nối Chrome thật, 4 event ×15 client =60 mẫu; p95=${p95}ms,max=${max}ms. Client SSE nhẹ, không đo hiệu năng render15 bản đồ đầy đủ.`);
    expect(p95).toBeLessThanOrEqual(2000); expect(max).toBeLessThanOrEqual(5000);
  },
};
