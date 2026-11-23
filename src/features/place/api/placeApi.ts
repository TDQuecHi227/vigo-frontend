import { axiosClient } from '@/lib/axiosClient';
import type {
  DestinationResult,
  PlaceDestinationsResponse,
  PlaceSearchResult,
  PlaceSearchResponse,
} from '../types/place.types';

export const placeApi = {
  // GET /places/destinations?q={query}
  async getDestinations(query = 'Vietnam'): Promise<DestinationResult[]> {
    const response = await axiosClient.get<PlaceDestinationsResponse>('/places/destinations', {
      params: { q: query },
    });
    return response.data?.results || [];
  },

  // GET /places/search
  async searchPlaces(params: {
    q?: string;
    areaId?: string;
    latitude?: number;
    longitude?: number;
    radiusMeters?: number;
    categories?: string;
    limit?: number;
    offset?: number;
  }): Promise<PlaceSearchResult[]> {
    const response = await axiosClient.get<PlaceSearchResponse>('/places/search', {
      params,
    });
    return response.data?.results || [];
  },

  // POST /places/resolve
  async resolvePlace(externalPlaceId: string) {
    const response = await axiosClient.post('/places/resolve', { externalPlaceId });
    return response.data;
  },

  // GET /places/{placeId}
  async getPlaceById(placeId: string) {
    const response = await axiosClient.get(`/places/${placeId}`);
    return response.data;
  },
};

