import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { httpStatus } from '@/lib/apiError';
import { TRIP_KEYS } from '@/features/trip/hooks/useTrips';
import { itineraryKey } from '@/features/trip-planner/hooks/useItinerary';
import { interactionKeys } from '../api/interactionKeys';
import { voteApi } from '../api/voteApi';
import { commentApi } from '../api/commentApi';
import { createIdempotencySlot } from '../lib/idempotency';

export function useVotes(tripId: string, itemId: string) { return useQuery({ queryKey: interactionKeys.votes(tripId, itemId), queryFn: () => voteApi.list(tripId, itemId), enabled: !!itemId, retry: false, refetchInterval: (query) => query.state.data?.some((vote) => vote.status === 'OPEN' || vote.nextAction === 'AWAITING_RESOLUTION') ? 30_000 : false }); }
export function useComments(tripId: string, itemId: string, page: number) { return useQuery({ queryKey: interactionKeys.comments(tripId, itemId, page), queryFn: () => commentApi.list(tripId, itemId, page), enabled: !!itemId, retry: false }); }
export function useInteractionMutation<T>(tripId: string, action: (input: T, key: string) => Promise<unknown>, onSuccess?: () => void) {
  const client = useQueryClient();
  const [slot] = useState(createIdempotencySlot);
  const invalidate = () => Promise.all([interactionKeys.all(tripId), itineraryKey(tripId), TRIP_KEYS.detail(tripId)].map((queryKey) => client.invalidateQueries({ queryKey })));
  return useMutation({ mutationFn: (input: T) => action(input, slot.keyFor(input)), onSuccess: async () => { slot.clear(); await invalidate(); onSuccess?.(); }, onError: (error) => { const status = httpStatus(error); if (status === 409) slot.clear(); if (status === 409 || status === 403 || status === 404) void invalidate(); } });
}
