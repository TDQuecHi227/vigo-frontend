import { axiosClient } from '@/lib/axiosClient';
import type {
  DestinationResult,
  PlaceCategory,
  PlaceDestinationsResponse,
  PlaceSearchResult,
  PlaceSearchResponse,
  ResolvedPlaceResponse,
} from '../types/place.types';

export const placeApi = {
  // GET /places/destinations?q={query}
  async getDestinations(query = 'Vietnam', signal?: AbortSignal): Promise<DestinationResult[]> {
    const response = await axiosClient.get<PlaceDestinationsResponse>('/places/destinations', {
      params: { q: query },
      signal,
    });
    return response.data?.results || [];
  },

  // GET /places/search
  async searchPlaces(params: {
    q?: string;
    category?: PlaceCategory;
    latitude?: number;
    longitude?: number;
    radiusMeters?: number;
    limit?: number;
  }, signal?: AbortSignal): Promise<PlaceSearchResult[]> {
    const response = await axiosClient.get<PlaceSearchResponse>('/places/search', {
      params,
      signal,
    });
    return response.data?.results || [];
  },

  // POST /places/resolve
  async resolvePlace(externalPlaceId: string): Promise<ResolvedPlaceResponse> {
    const response = await axiosClient.post<ResolvedPlaceResponse>('/places/resolve', { externalPlaceId });
    return response.data;
  },

  // GET /places/{placeId}
  async getPlaceById(placeId: string, signal?: AbortSignal): Promise<ResolvedPlaceResponse> {
    const response = await axiosClient.get<ResolvedPlaceResponse>(`/places/${placeId}`, { signal });
    return response.data;
  },
};
