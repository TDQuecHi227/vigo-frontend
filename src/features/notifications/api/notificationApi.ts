import { axiosClient } from '@/lib/axiosClient';
import type { NotificationPage, ReadAllResult, UnreadCount, UserNotification } from '../types/notification.types';

export const NOTIFICATIONS_PAGE_SIZE = 20;

export const notificationApi = {
  async list(page: number, signal?: AbortSignal): Promise<NotificationPage> {
    return (await axiosClient.get<NotificationPage>('/notifications', {
      params: { page, size: NOTIFICATIONS_PAGE_SIZE }, signal,
    })).data;
  },
  async unreadCount(signal?: AbortSignal): Promise<UnreadCount> {
    return (await axiosClient.get<UnreadCount>('/notifications/unread-count', { signal })).data;
  },
  async markRead(id: string): Promise<UserNotification> {
    return (await axiosClient.patch<UserNotification>(`/notifications/${encodeURIComponent(id)}/read`)).data;
  },
  async markAllRead(): Promise<ReadAllResult> {
    return (await axiosClient.patch<ReadAllResult>('/notifications/read-all')).data;
  },
};
