import { axiosClient } from '@/lib/axiosClient';
import type { Place, PlaceResult, Destination, Attribution, SearchParams } from '../types/place.types';
export const placeApi = {
  async destinations(q: string, signal?: AbortSignal) { return (await axiosClient.get<{ results: Destination[]; attributions: Attribution[] }>('/places/destinations', { params: { q }, signal })).data; },
  async search(params: SearchParams, signal?: AbortSignal) { return (await axiosClient.get<{ results: PlaceResult[]; offset: number; limit: number; nextOffset: number | null }>('/places/search', { params, signal })).data; },
  async resolve(externalPlaceId: string) { return (await axiosClient.post<Place>('/places/resolve', { externalPlaceId })).data; },
  async get(placeId: string, signal?: AbortSignal) { return (await axiosClient.get<Place>(`/places/${placeId}`, { signal })).data; },
};
