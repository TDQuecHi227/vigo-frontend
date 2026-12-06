import { axiosClient } from '@/lib/axiosClient';
import type { ActivityLogPage } from '../types/activityLog.types';

export const ACTIVITY_LOG_PAGE_SIZE = 20;

export const activityLogApi = {
  async list(tripId: string, page: number, signal?: AbortSignal): Promise<ActivityLogPage> {
    return (await axiosClient.get<ActivityLogPage>(`/trips/${encodeURIComponent(tripId)}/activity-logs`, {
      params: { page, size: ACTIVITY_LOG_PAGE_SIZE }, signal,
    })).data;
  },
};
