import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { env } from '@/config/env';
import { STORAGE_KEYS } from '@/config/constants';
import { authApi } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { getAccessToken, refreshAuthSession, expireSession } from '@/lib/authSession';
import { httpStatus } from '@/lib/apiError';
export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  useEffect(() => {
    let active = true;
    const revision = useAuthStore.getState().revision;
    const onExpired = () => client.clear();
    window.addEventListener('vigo:auth:expired', onExpired);
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (!env.ENABLE_MOCK && (getAccessToken() || refreshToken)) {
      void client.fetchQuery({ queryKey: ['auth', 'me'], retry: false, queryFn: async () => {
        if (!getAccessToken()) await refreshAuthSession();
        return authApi.getMe();
      } }).then((user) => {
        if (active && useAuthStore.getState().revision === revision) useAuthStore.getState().setUser(user);
      }).catch((error: unknown) => {
        if (active && useAuthStore.getState().revision === revision && [401, 403].includes(httpStatus(error) || 0)) expireSession();
      }).finally(() => { if (active && useAuthStore.getState().revision === revision) useAuthStore.getState().setLoading(false); });
    } else useAuthStore.getState().setLoading(false);
    return () => { active = false; window.removeEventListener('vigo:auth:expired', onExpired); };
  }, [client]);
  return children;
}
