import { useQuery } from '@tanstack/react-query';
import { itineraryApi } from '../api/itineraryApi';

export const foodSuggestionsKey = (
  tripId: string,
  itemId: string,
  startTime?: string,
  anchorSignature?: string
) =>
  [
    'food-suggestions',
    tripId,
    itemId,
    startTime || '',
    anchorSignature || '',
  ] as const;

interface UseFoodSuggestionsOptions {
  tripId: string;
  itemId: string;
  startTime?: string;
  anchorSignature?: string;
  enabled?: boolean;
  limit?: number;
}

export function useFoodSuggestions({
  tripId,
  itemId,
  startTime,
  anchorSignature,
  enabled = true,
  limit = 8,
}: UseFoodSuggestionsOptions) {
  return useQuery({
    queryKey: foodSuggestionsKey(tripId, itemId, startTime, anchorSignature),
    queryFn: ({ signal }) =>
      itineraryApi.getFoodSuggestions(tripId, itemId, { limit }, signal),
    enabled: Boolean(enabled && tripId && itemId),
    staleTime: 120_000,
    retry: false,
  });
}
