export interface DestinationResult {
  areaId: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface PlaceSearchResult {
  provider?: string;
  externalPlaceId: string;
  name: string;
  address: string;
  latitude?: number;
  longitude?: number;
  mapUri?: string;
  categories?: string[];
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
  place: PlaceSearchResult;
  updatedAt: string;
}

