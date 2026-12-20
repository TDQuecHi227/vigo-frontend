import type { TripMemberResponse, TripRole } from '../types/trip.types';

export const MAX_TRIP_MEMBERS = 15;

export interface TripPermissionState {
  role: TripRole | null;
  isResolved: boolean;
  isOrganizer: boolean;
  isMember: boolean;
  isViewer: boolean;
  canWrite: boolean;
  canInvite: boolean;
  canDeleteTrip: boolean;
  canEditBudget: boolean;
}

/**
 * Resolves the current user's trip-level permissions from trip members.
 * Never grants write/organizer capabilities before the user's trip role is resolved.
 */
export function resolveTripPermissions(
  members: TripMemberResponse[] | undefined,
  currentUserId: string | undefined,
  isMembersLoading = false
): TripPermissionState {
  if (isMembersLoading || !members || !currentUserId) {
    return {
      role: null,
      isResolved: false,
      isOrganizer: false,
      isMember: false,
      isViewer: false,
      canWrite: false,
      canInvite: false,
      canDeleteTrip: false,
      canEditBudget: false,
    };
  }

  const currentMember = members.find((m) => m.userId === currentUserId);
  const role = currentMember?.role ?? null;
  const isOrganizer = role === 'ORGANIZER';
  const isMember = role === 'MEMBER';
  const isViewer = role === 'VIEWER';

  return {
    role,
    isResolved: role !== null,
    isOrganizer,
    isMember,
    isViewer,
    canWrite: isOrganizer || isMember,
    canInvite: isOrganizer || isMember,
    canDeleteTrip: isOrganizer,
    canEditBudget: isOrganizer,
  };
}
