import { useEffect, useRef, useState } from 'react';
import { env } from '@/config/env';
import { STORAGE_KEYS } from '@/config/constants';
import type { TripEventPayload } from '../types/vote.types';

const RECONNECT_DELAYS_MS = [2000, 5000, 10000, 10000, 10000];

export function useTripEvents(
  tripId: string,
  onEvent: (event: TripEventPayload) => void,
  onAccessDenied?: () => void,
  onReconnected?: () => void
): { isConnected: boolean } {
  const [isConnected, setIsConnected] = useState(false);
  const onEventRef = useRef(onEvent);
  const onAccessDeniedRef = useRef(onAccessDenied);
  const onReconnectedRef = useRef(onReconnected);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    onAccessDeniedRef.current = onAccessDenied;
  }, [onAccessDenied]);

  useEffect(() => {
    onReconnectedRef.current = onReconnected;
  }, [onReconnected]);

  useEffect(() => {
    if (!tripId) {
      return;
    }

    let cancelled = false;
    let attempt = 0;
    let hasConnectedOnce = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let controller: AbortController | null = null;

    const scheduleReconnect = () => {
      if (cancelled || attempt >= RECONNECT_DELAYS_MS.length) {
        return;
      }
      const delay = RECONNECT_DELAYS_MS[attempt];
      attempt += 1;
      retryTimer = setTimeout(() => {
        if (!cancelled) {
          void connect();
        }
      }, delay);
    };

    const connect = async () => {
      const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      if (!token || cancelled) {
        setIsConnected(false);
        return;
      }

      controller = new AbortController();

      try {
        const response = await fetch(`${env.API_BASE_URL}/trips/${tripId}/events`, {
          method: 'GET',
          headers: {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          setIsConnected(false);
          if (response.status === 403) {
            onAccessDeniedRef.current?.();
            return;
          }
          if (response.status === 401 || response.status === 429) {
            return;
          }
          scheduleReconnect();
          return;
        }

        const wasReconnect = hasConnectedOnce;
        hasConnectedOnce = true;
        attempt = 0;
        setIsConnected(true);
        if (wasReconnect) {
          onReconnectedRef.current?.();
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            const dataLines = frame
              .split(/\r?\n/)
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trim());

            if (dataLines.length === 0) continue;
            const rawData = dataLines.join('\n').trim();
            if (!rawData) continue;

            try {
              const parsed = JSON.parse(rawData) as TripEventPayload;
              if (parsed && parsed.type && parsed.tripId) {
                onEventRef.current(parsed);
              }
            } catch {
              // Ignore heartbeat/ready frames that are not JSON TripEventPayload
            }
          }
        }

        setIsConnected(false);
        if (!cancelled) {
          scheduleReconnect();
        }
      } catch (err) {
        setIsConnected(false);
        if (!cancelled && (err as { name?: string })?.name !== 'AbortError') {
          scheduleReconnect();
        }
      }
    };

    void connect();

    return () => {
      cancelled = true;
      setIsConnected(false);
      if (retryTimer) {
        clearTimeout(retryTimer);
      }
      if (controller) {
        controller.abort();
      }
    };
  }, [tripId]);

  return { isConnected: Boolean(tripId) && isConnected };
}
