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
}

export interface UpdateItineraryItemRequest {
  expectedVersion: number;
  title?: string;
  startTime?: string; // HH:mm
  endTime?: string;   // HH:mm
  note?: string;
  flexible?: boolean;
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

