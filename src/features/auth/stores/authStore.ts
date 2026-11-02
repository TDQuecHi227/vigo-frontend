import { create } from 'zustand';
import { STORAGE_KEYS } from '@/config/constants';
import type { AuthSession, AuthUser } from '../types/auth.types';

interface AuthState {
  user: AuthUser | null;
  setUser: (user: AuthUser) => void;
  setSession: (session: AuthSession) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  setSession: (session) => {
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, session.accessToken);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, session.refreshToken);
    // Tokens follow the existing Axios storage contract; passwords are never persisted.
    set({ user: session.user });
  },
  clearAuth: () => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_INFO);
    set({ user: null });
  },
}));
