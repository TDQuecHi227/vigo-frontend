import { create } from 'zustand';

interface RecoveryState {
  email: string;
  requestedAt: number;
  completed: boolean;
  requestSent: (email: string) => void;
  complete: () => void;
  clear: () => void;
}

// Intentionally memory-only: no password, OTP, or email-link token is persisted.
export const useRecoveryStore = create<RecoveryState>((set) => ({
  email: '', requestedAt: 0, completed: false,
  requestSent: (email) => set({ email, requestedAt: Date.now(), completed: false }),
  complete: () => set({ completed: true }),
  clear: () => set({ email: '', requestedAt: 0, completed: false }),
}));
