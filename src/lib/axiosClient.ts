import axios, { type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import { expireSession, getAccessToken, refreshAuthSession } from './authSession';
import { useAuthStore } from '@/features/auth/stores/authStore';
type SessionRequest = InternalAxiosRequestConfig & { _retry?: boolean; _authRevision?: number };
export const axiosClient = axios.create({ baseURL: env.API_BASE_URL, headers: { 'Content-Type': 'application/json' }, timeout: 15000 });
axiosClient.interceptors.request.use((config) => {
  const request = config as SessionRequest;
  const revision = useAuthStore.getState().revision;
  if (request._authRevision !== undefined && request._authRevision !== revision) throw new axios.CanceledError('Phiên đăng nhập đã thay đổi.');
  request._authRevision = revision;
  const token = getAccessToken();
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});
const publicPaths = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/verify-email', '/auth/resend-verification', '/auth/forgot-password', '/auth/reset-password'];
axiosClient.interceptors.response.use((response) => {
  const request = response.config as SessionRequest;
  if (!publicPaths.includes(request.url?.split('?')[0] || '') && request._authRevision !== useAuthStore.getState().revision) throw new axios.CanceledError('Phiên đăng nhập đã thay đổi.');
  return response;
}, async (error: unknown) => {
  if (!axios.isAxiosError(error)) throw error;
  const request = error.config as SessionRequest | undefined;
  if (!request || error.response?.status !== 401 || publicPaths.includes(request.url?.split('?')[0] || '')) throw error;
  if (request._authRevision !== useAuthStore.getState().revision) throw error;
  if (request._retry) { expireSession(); throw error; }
  request._retry = true;
  const previous = String(request.headers.Authorization || '').replace(/^Bearer /i, '');
  request.headers.Authorization = 'Bearer ' + await refreshAuthSession(previous);
  return axiosClient(request);
});
