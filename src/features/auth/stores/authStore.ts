import { create } from 'zustand';
import { STORAGE_KEYS } from '@/config/constants';
import { queryClient } from '@/lib/queryClient';
import type { AuthSession, AuthUser } from '../types/auth.types';

export type UserInfo = AuthUser;

interface AuthState {
  user: UserInfo | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  // Actions
  setAuth: (user: UserInfo, accessToken: string, refreshToken?: string) => void;
  setSession: (session: AuthSession) => void;
  setUser: (user: UserInfo) => void;
  logout: () => void;
  clearAuth: () => void;
}

const getInitialToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (!token || token.startsWith('dev-mock')) {
      localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      return null;
    }
    return token;
  } catch {
    return null;
  }
};

const getInitialRefreshToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const token = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (!token || token.startsWith('dev-mock')) {
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      return null;
    }
    return token;
  } catch {
    return null;
  }
};

const getInitialUser = (): UserInfo | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_INFO);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.id?.startsWith('dev-user')) {
      localStorage.removeItem(STORAGE_KEYS.USER_INFO);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

const initialToken = getInitialToken();
const initialRefreshToken = getInitialRefreshToken();
const initialUser = getInitialUser();

export const useAuthStore = create<AuthState>((set) => ({
  user: initialUser,
  accessToken: initialToken,
  refreshToken: initialRefreshToken,
  isAuthenticated: !!(initialToken && initialUser),
  isLoading: false,

  setAuth: (user, accessToken, refreshToken) => {
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(user));
    if (refreshToken) {
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    }
    set({
      user,
      accessToken,
      refreshToken: refreshToken || null,
      isAuthenticated: true,
    });
  },

  setSession: (session: AuthSession) => {
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, session.accessToken);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, session.refreshToken);
    localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(session.user));
    set({
      user: session.user,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      isAuthenticated: true,
    });
  },

  setUser: (user) => {
    localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(user));
    set({ user, isAuthenticated: true });
  },

  clearAuth: () => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_INFO);
    sessionStorage.removeItem('vigo_post_login_redirect');
    queryClient.clear();
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_INFO);
    sessionStorage.removeItem('vigo_post_login_redirect');
    queryClient.clear();
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },
}));
