import type { PagedResponse } from '@/types/api.types';

export type NotificationType =
  | 'COMMENT_ADDED'
  | 'VOTE_RESULT'
  | 'INVITATION_RECEIVED'
  | 'MEMBER_JOINED'
  | 'ITINERARY_CHANGED'
  | 'EXPENSE_ADDED'
  | 'FINANCE_UPDATED'
  | 'REPORT_UPDATED';

export interface UserNotification {
  id: string;
  tripId: string | null;
  eventId: string | null;
  type: NotificationType | (string & {});
  message: string;
  read: boolean;
  entityType: string | null;
  entityId: string | null;
  createdAt: string;
}

export type NotificationPage = PagedResponse<UserNotification>;
export interface UnreadCount { count: number }
export interface ReadAllResult { updatedCount: number }
