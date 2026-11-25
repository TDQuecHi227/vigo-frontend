import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { STORAGE_KEYS } from '@/config/constants';
import { env } from '@/config/env';
import { authApi } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/features/auth/stores/authStore';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  useEffect(() => {
    let active = true;
    const expire = () => { useAuthStore.getState().clearAuth(); queryClient.clear(); };
    window.addEventListener('vigo:auth:expired', expire);
    const initialToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (!env.ENABLE_MOCK && initialToken) {
      // fetchQuery deduplicates the StrictMode mount and keeps startup errors handled.
      void queryClient.fetchQuery({ queryKey: ['auth', 'me'], queryFn: authApi.getMe, retry: false })
        .then((user) => { if (active && localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) === initialToken) useAuthStore.getState().setUser(user); })
        .catch(() => { /* Network failures must not silently sign the user out. */ });
    }
    return () => { active = false; window.removeEventListener('vigo:auth:expired', expire); };
  }, [queryClient]);
  return children;
}
