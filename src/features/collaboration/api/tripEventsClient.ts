import { env } from '@/config/env';
import { expireSession, getAccessToken, refreshAuthSession } from '@/lib/authSession';
import { SseParser, type SseFrame } from './sseParser';
import { useAuthStore } from '@/features/auth/stores/authStore';
export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'forbidden' | 'expired';
interface Options { signal: AbortSignal; state: (state: ConnectionState) => void; ready: () => void; event: (frame: SseFrame) => void }
export function waitForReconnect(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) { reject(signal.reason); return; }
    const abort = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, ms);
    signal.addEventListener('abort', abort, { once: true });
  });
}
export async function runTripEvents(tripId: string, options: Options) {
  const { signal } = options;
  const revision = useAuthStore.getState().revision;
  const stopped = () => signal.aborted || revision !== useAuthStore.getState().revision;
  let failures = 0;
  while (!stopped()) {
    options.state(failures ? 'reconnecting' : 'connecting');
    try {
      let token = getAccessToken();
      if (!token) { expireSession(); options.state('expired'); return; }
      const open = () => fetch(`${env.API_BASE_URL.replace(/\/$/, '')}/trips/${tripId}/events`, { headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' }, cache: 'no-store', signal });
      let response = await open();
      if (stopped()) { await response.body?.cancel(); return; }
      if (response.status === 401) {
        await response.body?.cancel(); token = await refreshAuthSession(token);
        if (stopped()) return;
        response = await open();
        if (stopped()) { await response.body?.cancel(); return; }
      }
      if ([401, 403, 404].includes(response.status)) {
        await response.body?.cancel();
        if (response.status === 401) expireSession();
        options.state(response.status === 401 ? 'expired' : 'forbidden'); return;
      }
      if (!response.ok || !response.headers.get('content-type')?.includes('text/event-stream') || !response.body) { await response.body?.cancel(); throw new Error('Stream chưa sẵn sàng.'); }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let ready = false;
      const parser = new SseParser((frame) => {
        if (frame.event === 'STREAM_READY') { ready = true; options.state('connected'); options.ready(); }
        else if (ready) options.event(frame);
      });
      const started = Date.now();
      try {
        while (!stopped()) { const { value, done } = await reader.read(); if (done || stopped()) break; parser.push(decoder.decode(value, { stream: true })); }
      } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
      if (Date.now() - started > 10_000) failures = 0;
    } catch {
      if (stopped()) return;
      if (!getAccessToken()) { options.state('expired'); return; }
    }
    if (stopped()) return;
    failures++;
    options.state('reconnecting');
    await waitForReconnect(Math.min(30_000, 1000 * 2 ** Math.min(failures - 1, 5)) * (0.8 + Math.random() * 0.4), signal).catch(() => {});
  }
}
