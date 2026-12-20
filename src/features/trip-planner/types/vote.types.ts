import type { ItineraryItemResponse } from './planner.types';

export type VoteStatus = 'OPEN' | 'CLOSED';

export type VoteResolutionState =
  | 'PENDING'
  | 'CONFIRMED'
  | 'SUPERSEDED'
  | 'CANCELLED';

export type VoteCloseReason = 'MANUAL' | 'DEADLINE';

export type VoteNextAction =
  | 'VOTING'
  | 'AWAITING_RESOLUTION'
  | 'CONFIRM_TOP_OPTION'
  | 'FOLLOW_RUNOFF'
  | 'ORGANIZER_CHOOSE_TIED_OPTION'
  | 'REOPEN_ONCE'
  | 'ORGANIZER_CHOOSE_OPTION'
  | 'ORGANIZER_CHOOSE_OR_CANCEL'
  | 'NONE';

export interface VoteOptionResponse {
  id: string;
  placeId: string;
  voteCount: number;
}

export interface VoteResponse {
  id: string;
  tripId: string;
  itemId: string;
  createdByUserId: string;
  status: VoteStatus;
  resolutionState: VoteResolutionState;
  closeReason: VoteCloseReason | null;
  version: number;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  rootVoteId: string;
  parentVoteId: string | null;
  roundNumber: number;
  runoffDurationSeconds: number | null;
  tieBreakUsed: boolean;
  noBallotRetryUsed: boolean;
  reconfirmationRequired: boolean;
  selectedOptionId: string | null;
  nextVoteId: string | null;
  options: VoteOptionResponse[];
  totalBallots: number;
  myOptionId: string | null;
  nextAction: VoteNextAction;
}

export interface ConfirmedItemResponse {
  tripId: string;
  itemId: string;
  placeId: string;
  version: number;
}

export interface ConfirmVoteResponse {
  vote: VoteResponse;
  item: ConfirmedItemResponse;
}

export interface AddVoteOptionRequest {
  placeId: string;
  expiresAt?: string;
  runoffDurationSeconds?: number;
  expectedVersion?: number;
}

export interface CastBallotRequest {
  optionId: string;
  expectedVersion: number;
}

export interface VoteVersionRequest {
  expectedVersion: number;
}

export interface VoteDeadlineRequest {
  expectedVersion: number;
  expiresAt: string;
}

export interface ConfirmVoteRequest {
  expectedVersion: number;
  expectedItemVersion: number;
  optionId: string;
}

export interface CreateVoteRequest {
  placeIds: string[];
  expiresAt: string;
  expectedItemVersion: number;
  runoffDurationSeconds?: number;
}

export type TripEventType =
  | 'TRIP_UPDATED'
  | 'ITINERARY_UPDATED'
  | 'VOTE_UPDATED'
  | 'COMMENT_CREATED'
  | 'COMMENT_UPDATED'
  | 'COMMENT_DELETED'
  | 'MEMBERSHIP_UPDATED'
  | 'FINANCE_UPDATED';

export interface TripEventPayload {
  eventId: string;
  type: TripEventType;
  tripId: string;
  entityId?: string;
  itemId?: string;
  actorUserId?: string;
  action: string;
  version: number;
  occurredAt: string;
  affectedDayIds?: string[];
  affectedItemIds?: string[];
  removedItemIds?: string[];
  nextVoteId?: string | null;
  changedFields?: string[];
}

export interface VoteCardViewModel {
  vote: VoteResponse;
  item: ItineraryItemResponse;
  dayId: string;
  dayLabel: string;
  dayNumber: number;
  history: VoteResponse[];
}

export interface DroppedPlaceData {
  itemId?: string;
  externalPlaceId?: string;
  id?: string;
  title?: string;
  name?: string;
  address?: string;
  imageUrl?: string;
  costVND?: number;
  category?: string;
  latitude?: number;
  longitude?: number;
}

export interface CommentResponse {
  id: string;
  tripId: string;
  itemId: string;
  memberId: string;
  authorUserId: string;
  displayName: string;
  content: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface PagedCommentResponse {
  content: CommentResponse[];
  page?: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

export interface CreateCommentRequest {
  content: string;
}

export interface UpdateCommentRequest {
  content: string;
  expectedVersion: number;
}
