import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { notificationApi } from '../api/notificationApi';
import type { NotificationPage, UserNotification } from '../types/notification.types';

export const notificationKeys = {
  user: (userId: string) => ['notifications', userId] as const,
  list: (userId: string, page: number) => ['notifications', userId, 'list', page] as const,
  lists: (userId: string) => ['notifications', userId, 'list'] as const,
  unread: (userId: string) => ['notifications', userId, 'unread-count'] as const,
  read: (userId: string) => ['notifications', userId, 'mark-read'] as const,
};

function useNotificationAccount() {
  const userId = useAuthStore((state) => state.user?.id || '');
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  return { userId, enabled: authenticated && !!userId };
}

const queryOptions = {
  staleTime: 15_000,
  gcTime: 0,
  retry: false,
  refetchOnWindowFocus: 'always',
  refetchOnReconnect: 'always',
  refetchInterval: 30_000,
  refetchIntervalInBackground: false,
} as const;

export function useNotificationList(page: number, listEnabled = true) {
  const { userId, enabled } = useNotificationAccount();
  return useQuery({
    ...queryOptions,
    queryKey: notificationKeys.list(userId, page),
    queryFn: ({ signal }) => notificationApi.list(page, signal),
    enabled: enabled && listEnabled,
  });
}

export function useUnreadNotifications() {
  const { userId, enabled } = useNotificationAccount();
  return useQuery({
    ...queryOptions,
    queryKey: notificationKeys.unread(userId),
    queryFn: ({ signal }) => notificationApi.unreadCount(signal),
    enabled,
  });
}

/** Replace only the returned notification; never mark newly arrived items read. */
export function replaceReadNotification(page: NotificationPage | undefined, updated: UserNotification) {
  return page && { ...page, content: page.content.map((item) => item.id === updated.id ? updated : item) };
}

export function useNotificationActions() {
  const { userId } = useNotificationAccount();
  const client = useQueryClient();
  const root = notificationKeys.user(userId);
  const sameAccount = () => !!userId && useAuthStore.getState().isAuthenticated && useAuthStore.getState().user?.id === userId;
  const mutationKey = notificationKeys.read(userId);
  // Sharing the key prevents the page and its rows from exposing conflicting actions.
  const pending = useMutationState({ filters: { mutationKey, status: 'pending', exact: true }, select: (mutation) => mutation.state.variables });

  const mutation = useMutation({
    mutationKey,
    mutationFn: async (action: { kind: 'one'; id: string } | { kind: 'all' }) =>
      action.kind === 'one' ? notificationApi.markRead(action.id) : notificationApi.markAllRead(),
    retry: false,
    onMutate: async () => { await client.cancelQueries({ queryKey: root }); },
    onSuccess: (response, action) => {
      if (!sameAccount() || action.kind !== 'one' || !('id' in response)) return;
      client.setQueriesData<NotificationPage>({ queryKey: notificationKeys.lists(userId) }, (page) => replaceReadNotification(page, response));
    },
    // Re-fetch the true count and every mounted page, including on uncertain network errors.
    // read-all returns a count, not a snapshot of which items were changed.
    onSettled: async () => { if (sameAccount()) await client.invalidateQueries({ queryKey: root }); },
  });

  return { ...mutation, busy: pending.length > 0 };
}
