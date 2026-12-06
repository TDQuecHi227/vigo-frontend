export type PlaceCategory =
  | 'FOOD'
  | 'SIGHTSEEING'
  | 'ACCOMMODATION'
  | 'ENTERTAINMENT'
  | 'SHOPPING'
  | 'TRANSPORT'
  | 'OTHER';

export type PlaceProvider = 'GOONG' | 'VIGO_CURATED';

export type MealSlot =
  | 'BREAKFAST'
  | 'LUNCH'
  | 'AFTERNOON_SNACK'
  | 'DINNER'
  | 'LATE_NIGHT';

export interface DestinationResult {
  externalPlaceId?: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface PlaceSearchResult {
  provider?: PlaceProvider | string;
  externalPlaceId: string;
  name: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  mapUri?: string | null;
  categories?: string[];
  attributions?: Array<{ provider: string; providerUri?: string }>;
  rating?: number;
  categoryLabel?: string;
  distanceFromPrevious?: string;
}

export interface PlaceDestinationsResponse {
  results: DestinationResult[];
  attributions?: Array<{ provider: string; providerUri?: string }>;
}

export interface PlaceSearchResponse {
  results: PlaceSearchResult[];
  offset: number;
  limit: number;
  nextOffset?: number | null;
}

export interface ResolvedPlaceResponse {
  id: string;
  externalPlaceId: string;
  provider?: PlaceProvider;
  name: string;
  address?: string;
  latitude: number | null;
  longitude: number | null;
  categories: string[];
  priceLevel?: number | null;
  rating?: number | null;
  imageUrl?: string | null;
  openingHours?: unknown;
  updatedAt?: string;
  description?: string | null;
  destinationKey?: string | null;
  mealSlots?: MealSlot[];
  specialties?: string[];
  isCuratedLocal?: boolean | null;
}
