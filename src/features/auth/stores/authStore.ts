import { create } from 'zustand';
import { STORAGE_KEYS } from '@/config/constants';

export interface UserInfo {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  role?: string;
  authProvider?: string;
  status?: string;
  systemRole?: string;
}

interface AuthState {
  user: UserInfo | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  // Actions
  setAuth: (user: UserInfo, accessToken: string, refreshToken?: string) => void;
  setUser: (user: UserInfo) => void;
  logout: () => void;
}

const getInitialToken = (): string | null => {
  const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  if (!token || token.startsWith('dev-mock')) {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    return null;
  }
  return token;
};

const getInitialRefreshToken = (): string | null => {
  const token = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  if (!token || token.startsWith('dev-mock')) {
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    return null;
  }
  return token;
};

const getInitialUser = (): UserInfo | null => {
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

  setUser: (user) => {
    localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(user));
    set({ user });
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_INFO);
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },
}));
