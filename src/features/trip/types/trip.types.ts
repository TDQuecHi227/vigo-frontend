export type TripRole = 'ORGANIZER' | 'MEMBER' | 'VIEWER';

export type TripInvitationType = 'EMAIL' | 'LINK';

export type TripInvitationStatus = 'ACTIVE' | 'EXPIRED' | 'CONSUMED' | 'REVOKED';

export type EmailDeliveryStatus = 'PENDING' | 'SENT' | 'FAILED' | 'NOT_APPLICABLE';

export interface TripMemberResponse {
  id: string;
  userId: string;
  tripId: string;
  role: TripRole;
  joinedAt: string;
  displayName?: string;
  email?: string;
  avatarUrl?: string;
}

export interface UpdateTripMemberRoleRequest {
  role: TripRole;
}

export interface TripInvitationResponse {
  id: string;
  type: TripInvitationType;
  email?: string;
  role: TripRole;
  expiresAt?: string;
  status: TripInvitationStatus;
  createdAt: string;
  createdBy?: string;
  emailDeliveryStatus?: EmailDeliveryStatus;
  lastSentAt?: string;
}

export interface CreateTripInvitationRequest {
  type: TripInvitationType;
  email?: string;
  role?: TripRole;
  expiresAt?: string;
}

export interface CreateTripInvitationResponse {
  invitation: TripInvitationResponse;
  invitationUrl?: string;
}

export interface TripInvitationPreviewResponse {
  tripId: string;
  tripName: string;
  destination: string;
  startDate: string;
  endDate: string;
  estimatedBudget?: number;
  role: TripRole;
  type: TripInvitationType;
  status: TripInvitationStatus;
  expiresAt?: string;
  memberCount: number;
  maxMembers: number;
  inviterName?: string;
  alreadyMember: boolean;
}

export interface AcceptTripInvitationResponse {
  tripId: string;
  tripName: string;
  member: TripMemberResponse;
  alreadyMember: boolean;
}

export interface ItineraryItemResponse {
  id: string;
  title: string;
  order: number;
  startTime?: string;
  endTime?: string;
  note?: string;
  placeId?: string;
  updatedAt?: string;
}

export interface ItineraryDayResponse {
  id: string;
  date: string;
  items: ItineraryItemResponse[];
}

export interface TripResponse {
  id: string;
  name: string;
  destination: string;
  latitude?: number;
  longitude?: number;
  startDate: string; // ISO 8601 string
  endDate: string;   // ISO 8601 string
  estimatedBudget: number;
  invitations?: TripInvitationResponse[];
  itineraryDays?: ItineraryDayResponse[];
  collaborationVersion?: number;
  updatedAt?: string;
  // UI Enhancements
  coverUrl?: string;
  members?: TripMemberResponse[];
}

export interface CreateTripRequest {
  name: string;
  destination: string;
  latitude?: number;
  longitude?: number;
  startDate: string; // ISO 8601 string
  endDate: string;   // ISO 8601 string
  estimatedBudget?: number;
}

export interface UpdateTripRequest {
  name?: string;
  destination?: string;
  latitude?: number;
  longitude?: number;
  startDate?: string;
  endDate?: string;
  estimatedBudget?: number;
  expectedCollaborationVersion: number;
}

export interface TripDateRangePreviewRequest {
  startDate: string; // ISO 8601 Instant
  endDate: string;   // ISO 8601 Instant
}

export interface TripDateRangeDayMapping {
  oldDayId: string | null;
  oldDayNumber: number;
  oldDate: string; // YYYY-MM-DD
  newDayNumber: number;
  newDate: string; // YYYY-MM-DD
}

export interface TripDateRangePreviewResponse {
  oldStartDate: string;
  oldEndDate: string;
  newStartDate: string;
  newEndDate: string;
  dayMappings: TripDateRangeDayMapping[];
  removedDayIds: string[];
  removedItemIds: string[];
  voteCount: number;
  commentCount: number;
  requiresDeletionConfirmation: boolean;
  collaborationVersion: number;
  previewToken: string;
  expiresAt: string;
}

export interface ApplyTripDateRangeRequest {
  previewToken: string;
}
