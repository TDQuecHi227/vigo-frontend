import { create } from 'zustand';
import { STORAGE_KEYS } from '@/config/constants';
import type { AuthSession, AuthUser } from '../types/auth.types';
export type UserInfo = AuthUser;
interface AuthState {
  user: AuthUser | null; accessToken: string | null; refreshToken: string | null;
  isAuthenticated: boolean; isLoading: boolean; revision: number;
  setAuth: (user: AuthUser, accessToken: string, refreshToken?: string) => void;
  setSession: (session: AuthSession) => void;
  refreshSession: (session: AuthSession) => void;
  setUser: (user: AuthUser) => void;
  setLoading: (loading: boolean) => void;
  clearAuth: () => void; logout: () => void;
}
function read(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
function initialUser(): AuthUser | null { try { const value = JSON.parse(read(STORAGE_KEYS.USER_INFO) || 'null'); return value?.id && !value.id.startsWith('dev-user') ? value : null; } catch { return null; } }
const accessToken = read(STORAGE_KEYS.ACCESS_TOKEN);
const refreshToken = read(STORAGE_KEYS.REFRESH_TOKEN);
const user = initialUser();
function persist(session: AuthSession) {
  localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, session.accessToken);
  localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, session.refreshToken);
  localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(session.user));
}
export const useAuthStore = create<AuthState>((set, get) => ({
  user, accessToken, refreshToken, isAuthenticated: !!(user && accessToken),
  isLoading: !!(accessToken || refreshToken), revision: 0,
  setLoading: (isLoading) => set({ isLoading }),
  setAuth: (user, accessToken, refreshToken) => {
    get().setSession({ user, accessToken, refreshToken: refreshToken || '', tokenType: 'Bearer', expiresIn: 0, sessionId: '' });
  },
  setSession: (session) => {
    persist(session);
    set((state) => ({ user: session.user, accessToken: session.accessToken, refreshToken: session.refreshToken, isAuthenticated: true, isLoading: false, revision: state.revision + 1 }));
  },
  refreshSession: (session) => {
    persist(session);
    set({ user: session.user, accessToken: session.accessToken, refreshToken: session.refreshToken, isAuthenticated: true });
  },
  setUser: (user) => { localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(user)); set({ user, isAuthenticated: true }); },
  clearAuth: () => {
    [STORAGE_KEYS.ACCESS_TOKEN, STORAGE_KEYS.REFRESH_TOKEN, STORAGE_KEYS.USER_INFO].forEach((key) => localStorage.removeItem(key));
    set((state) => ({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isLoading: false, revision: state.revision + 1 }));
  },
  logout: () => get().clearAuth(),
}));
