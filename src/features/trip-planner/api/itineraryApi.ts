import { axiosClient } from '@/lib/axiosClient';
import type { MealSlot } from '@/features/place/types/place.types';
import type {
  ItineraryResponse,
  ItineraryItemResponse,
  CreateItineraryItemRequest,
  UpdateItineraryItemRequest,
  ItemDeletionPreviewResponse,
  PlaceSearchResult,
  RouteResponse,
  RouteVehicle,
  FoodSuggestionsResponse,
} from '../types/planner.types';

export const itineraryApi = {
  // GET /trips/{tripId}/itinerary
  async getItinerary(tripId: string): Promise<ItineraryResponse> {
    const response = await axiosClient.get<ItineraryResponse>(`/trips/${tripId}/itinerary`);
    return response.data;
  },

  // POST /trips/{tripId}/itinerary/days/{dayId}/items
  async createItem(
    tripId: string,
    dayId: string,
    data: CreateItineraryItemRequest
  ): Promise<ItineraryItemResponse> {
    const response = await axiosClient.post<ItineraryItemResponse>(
      `/trips/${tripId}/itinerary/days/${dayId}/items`,
      data
    );
    return response.data;
  },

  // PATCH /trips/{tripId}/itinerary/items/{itemId}
  async updateItem(
    tripId: string,
    itemId: string,
    data: UpdateItineraryItemRequest
  ): Promise<ItineraryItemResponse> {
    const response = await axiosClient.patch<ItineraryItemResponse>(
      `/trips/${tripId}/itinerary/items/${itemId}`,
      data
    );
    return response.data;
  },

  // POST /trips/{tripId}/itinerary/items/{itemId}/deletion-preview
  async previewDeleteItem(
    tripId: string,
    itemId: string
  ): Promise<ItemDeletionPreviewResponse> {
    const response = await axiosClient.post<ItemDeletionPreviewResponse>(
      `/trips/${tripId}/itinerary/items/${itemId}/deletion-preview`
    );
    return response.data;
  },

  // DELETE /trips/{tripId}/itinerary/items/{itemId}
  async deleteItem(
    tripId: string,
    itemId: string,
    previewToken: string
  ): Promise<void> {
    await axiosClient.delete(
      `/trips/${tripId}/itinerary/items/${itemId}`,
      {
        params: { previewToken },
      }
    );
  },

  // DELETE /trips/{tripId}/itinerary/items/{itemId}/place
  async removeItemPlace(
    tripId: string,
    itemId: string,
    expectedVersion?: number
  ): Promise<ItineraryItemResponse> {
    const response = await axiosClient.delete<ItineraryItemResponse>(
      `/trips/${tripId}/itinerary/items/${itemId}/place`,
      {
        params: expectedVersion !== undefined ? { expectedVersion } : undefined,
      }
    );
    return response.data;
  },

  // GET /places/search
  async searchPlaces(q: string, limit = 10): Promise<PlaceSearchResult[]> {
    const response = await axiosClient.get<{ results: PlaceSearchResult[] }>(
      '/places/search',
      { params: { q, limit } }
    );
    return response.data?.results || [];
  },

  // GET /trips/{tripId}/itinerary/days/{dayNumber}/route
  async getDayRoute(
    tripId: string,
    dayNumber: number,
    vehicle: RouteVehicle = 'car',
    signal?: AbortSignal
  ): Promise<RouteResponse> {
    const response = await axiosClient.get<RouteResponse>(
      `/trips/${tripId}/itinerary/days/${dayNumber}/route`,
      { params: { vehicle }, signal }
    );
    return response.data;
  },

  // GET /trips/{tripId}/itinerary/items/{itemId}/food-suggestions
  async getFoodSuggestions(
    tripId: string,
    itemId: string,
    params?: { mealSlot?: MealSlot; limit?: number; radiusMeters?: number },
    signal?: AbortSignal
  ): Promise<FoodSuggestionsResponse> {
    const response = await axiosClient.get<FoodSuggestionsResponse>(
      `/trips/${tripId}/itinerary/items/${itemId}/food-suggestions`,
      { params, signal }
    );
    return response.data;
  },

  // PATCH /trips/{tripId}/itinerary/days/{dayId}/items/reorder
  async reorderDayItems(
    tripId: string,
    dayId: string,
    itemIds: string[]
  ): Promise<ItineraryItemResponse[]> {
    const response = await axiosClient.patch<ItineraryItemResponse[]>(
      `/trips/${tripId}/itinerary/days/${dayId}/items/reorder`,
      { itemIds }
    );
    return response.data;
  },

  // PATCH /trips/{tripId}/itinerary/items/{itemId}/move
  async moveItemToDay(
    tripId: string,
    itemId: string,
    data: { targetDayId: string; targetOrder?: number; expectedVersion: number }
  ): Promise<ItineraryItemResponse> {
    const response = await axiosClient.patch<ItineraryItemResponse>(
      `/trips/${tripId}/itinerary/items/${itemId}/move`,
      data
    );
    return response.data;
  },
};
