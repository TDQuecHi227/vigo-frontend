import { useCallback, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { TripEventPayload } from '@/features/trip-planner/types/vote.types';
import { activityLogApi } from '../api/activityLogApi';

export const activityLogKeys = {
  trip: (userId: string, tripId: string) => ['activity-logs', userId, tripId] as const,
  page: (userId: string, tripId: string, page: number) => ['activity-logs', userId, tripId, page] as const,
};

export function useActivityLogs(tripId: string, page: number) {
  const userId = useAuthStore((state) => state.user?.id || '');
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  return useQuery({
    queryKey: activityLogKeys.page(userId, tripId, page),
    queryFn: ({ signal }) => activityLogApi.list(tripId, page, signal),
    enabled: !!tripId && !!userId && authenticated,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
    refetchInterval: (query) => query.state.status === 'error' ? false : 30_000,
    refetchIntervalInBackground: false,
  });
}

/** Reuse the planner's stream; SSE is an invalidation hint, never a log DTO. */
export function useActivityLogSync(tripId: string) {
  const client = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id || '');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => { clearTimeout(timer.current); }, [tripId, userId]);

  return useCallback((event: TripEventPayload) => {
    if (!userId || event.tripId !== tripId) return;
    clearTimeout(timer.current);
    // Log persistence and stream delivery are separate listeners on the backend.
    // Coalesce bursts and give persistence time to finish before reading again.
    timer.current = setTimeout(() => {
      const account = useAuthStore.getState();
      if (account.isAuthenticated && account.user?.id === userId) {
        void client.invalidateQueries({ queryKey: activityLogKeys.trip(userId, tripId) });
      }
    }, 500);
  }, [client, tripId, userId]);
}
