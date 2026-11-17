import axios from 'axios';
import { env } from '@/config/env';
import { STORAGE_KEYS } from '@/config/constants';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { AuthSession } from '@/features/auth/types/auth.types';
import type { ApiResponse } from '@/types/api.types';

let pending: { token: string; promise: Promise<string> } | null = null;
export const getAccessToken = () => localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
export function expireSession() {
  useAuthStore.getState().clearAuth();
  window.dispatchEvent(new Event('vigo:auth:expired'));
}
/** REST and SSE share one rotation. A late 401 can reuse a replacement already received. */
export function refreshAuthSession(rejectedToken?: string | null): Promise<string> {
  const current = getAccessToken();
  if (rejectedToken && current && current !== rejectedToken) return Promise.resolve(current);
  const token = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  if (!token) { expireSession(); return Promise.reject(new Error('Phiên đăng nhập đã hết hạn.')); }
  if (pending?.token === token) return pending.promise;
  const revision = useAuthStore.getState().revision;
  const promise = axios.post<ApiResponse<AuthSession>>(`${env.API_BASE_URL.replace(/\/$/, '')}/auth/refresh`, { refreshToken: token }, { timeout: 15000 })
    .then(({ data }) => {
      if (revision !== useAuthStore.getState().revision || localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) !== token) throw new Error('Phiên đăng nhập đã thay đổi.');
      if (!data.success || !data.data?.accessToken || !data.data.refreshToken || !data.data.user) throw new Error('Kết quả làm mới phiên không hợp lệ.');
      useAuthStore.getState().refreshSession(data.data);
      return data.data.accessToken;
    }).catch((error: unknown) => {
      if (revision === useAuthStore.getState().revision && localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) === token) expireSession();
      throw error;
    }).finally(() => { if (pending?.promise === promise) pending = null; });
  pending = { token, promise };
  return promise;
}
