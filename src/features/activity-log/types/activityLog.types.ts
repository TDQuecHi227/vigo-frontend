import type { PagedResponse } from '@/types/api.types';

export interface TripActivityLog {
  id: string;
  actorId: string | null;
  tripId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  description: string;
  createdAt: string;
}

export type ActivityLogPage = PagedResponse<TripActivityLog>;
