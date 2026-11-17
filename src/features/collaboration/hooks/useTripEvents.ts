import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { TRIP_KEYS } from '@/features/trip/hooks/useTrips';
import { itineraryKey } from '@/features/trip-planner/hooks/useItinerary';
import { interactionKeys } from '@/features/interaction/api/interactionKeys';
import { runTripEvents, type ConnectionState } from '../api/tripEventsClient';
import { createSnapshotCoordinator } from '../api/snapshotCoordinator';

export function useTripEvents(tripId: string, enabled: boolean) {
  const client = useQueryClient();
  const revision = useAuthStore((state) => state.revision);
  const [state, setState] = useState<ConnectionState>('connecting');
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const snapshot = createSnapshotCoordinator(async () => {
      if (controller.signal.aborted) return;
      await Promise.all([TRIP_KEYS.detail(tripId), itineraryKey(tripId), interactionKeys.all(tripId)].map((queryKey) => client.invalidateQueries({ queryKey })));
    });
    let debounce: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => { void snapshot.request().catch(() => {}); };
    void runTripEvents(tripId, { signal: controller.signal, state: (value) => {
      if (!controller.signal.aborted) { setState(value); if (value === 'forbidden') refresh(); }
    }, ready: refresh, event: () => { clearTimeout(debounce); debounce = setTimeout(refresh, 150); } });
    return () => { controller.abort(); snapshot.dispose(); clearTimeout(debounce); };
  }, [tripId, enabled, revision, client]);
  return state;
}
