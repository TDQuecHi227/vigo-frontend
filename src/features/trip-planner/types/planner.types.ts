import type { ItineraryItemResponse } from '@/features/trip/types/trip.types';
export interface ItineraryDay { id: string; dayNumber: number; date: string; items: ItineraryItemResponse[] }
export interface Itinerary { tripId: string; timeZone: string; days: ItineraryDay[] }
export interface ActivityInput { title: string; startTime: string; endTime: string; note?: string }
export interface UpdateActivity extends ActivityInput { expectedVersion: number }
