import type {
  MealSlot,
  PlaceCategory,
  PlaceProvider,
} from '@/features/place/types/place.types';

export interface ItineraryItemResponse {
  id: string;
  title: string;
  order: number;
  startTime?: string;
  endTime?: string;
  note?: string;
  placeId?: string;
  flexible?: boolean;
  version?: number;
  updatedAt?: string;
  // UI extended properties
  placeName?: string;
  address?: string;
  imageUrl?: string;
  category?: string;
  rating?: number | null;
  priceLevel?: number | null;
  openingHours?: unknown;
  costVND?: number;
  voteConsensus?: string; // e.g. "75% Đồng ý (3/4 thành viên)"
  distanceText?: string;  // e.g. "Di chuyển 10 phút • 1.2 km"
}

export interface ItineraryDay {
  id: string;
  dayNumber: number;
  date: string; // YYYY-MM-DD or ISO
  label?: string; // e.g. "Thứ năm, 15/10"
  subtitle?: string; // e.g. "Phố Cổ Hội An & Du thuyền Sông Hoài"
  items: ItineraryItemResponse[];
}

export interface ItineraryResponse {
  tripId: string;
  timeZone: string;
  days: ItineraryDay[];
}

export interface CreateItineraryItemRequest {
  title: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  note?: string;
  flexible?: boolean;
  category?: PlaceCategory;
  placeId?: string;
}

export interface UpdateItineraryItemRequest {
  expectedVersion: number;
  title?: string;
  startTime?: string; // HH:mm
  endTime?: string;   // HH:mm
  note?: string;
  flexible?: boolean;
  category?: PlaceCategory;
  placeId?: string;
}

export interface ItemDeletionPreviewResponse {
  itemId: string;
  itemVersion: number;
  voteCount: number;
  commentCount: number;
  collaborationVersion: number;
  previewToken: string;
  expiresAt: string;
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
  imageUrl?: string;
}

export interface VotingCardData {
  id: string;
  placeName: string;
  proposerName: string;
  proposedAgo: string;
  imageUrl: string;
  status: 'VOTING' | 'CONSENSUS_REACHED';
  agreeCount: number;
  passCount: number;
  totalMembers: number;
  voters: Array<{
    name: string;
    choice: 'AGREE' | 'PASS';
    color: string;
  }>;
  note?: string;
  targetDayLabel?: string;
  startTime?: string;
  endTime?: string;
}

export interface ExploreGuide {
  id: string;
  title: string;
  author: string;
  authorAvatar?: string;
  coverImage: string;
  subtitle: string;
}

export type RouteVehicle = 'car' | 'bike' | 'taxi' | 'truck' | 'hd';

export interface RouteCoordinate {
  latitude: number;
  longitude: number;
}

export interface RouteLegResponse {
  fromItemId: string;
  toItemId: string;
  fromPlaceId: string;
  toPlaceId: string;
  distanceMeters: number;
  durationSeconds: number;
  polyline: RouteCoordinate[];
}

export interface RouteResponse {
  tripId: string;
  dayNumber: number;
  vehicle: string;
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  legs: RouteLegResponse[];
  polyline: RouteCoordinate[];
}

export interface FoodSuggestionAnchor {
  source: string;
  itemId?: string | null;
  name?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface FoodSuggestionItem {
  placeId?: string | null;
  externalPlaceId?: string | null;
  provider?: PlaceProvider | string | null;
  name: string;
  address?: string | null;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  rating?: number | null;
  priceLevel?: number | null;
  imageUrl?: string | null;
  categories?: string[];
  mealSlots?: MealSlot[];
  specialties?: string[];
  isCuratedLocal: boolean;
  distanceMeters?: number | null;
  score: number;
  matchReasons?: string[];
}

export interface FoodSuggestionsResponse {
  tripId: string;
  itemId: string;
  itemTitle?: string | null;
  startTime?: string | null;
  mealSlot: MealSlot;
  mealSlotLabel: string;
  destinationKey?: string | null;
  anchor?: FoodSuggestionAnchor | null;
  goongFallbackUsed: boolean;
  warning?: string | null;
  suggestions: FoodSuggestionItem[];
}

export interface InspectedFoodSuggestion {
  item: ItineraryItemResponse;
  suggestion: FoodSuggestionItem;
  mealSlotLabel?: string;
  anchorName?: string | null;
}

