import { create } from 'zustand';

const STORAGE_KEY = 'vigo_recovery_state';
const TTL_MS = 30 * 60 * 1000;

interface PersistedRecovery {
  email: string;
  requestedAt: number;
  completed: boolean;
}

function loadRecoveryState(): PersistedRecovery {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { email: '', requestedAt: 0, completed: false };
    const parsed = JSON.parse(raw) as Partial<PersistedRecovery>;
    if (!parsed.requestedAt || Date.now() - parsed.requestedAt > TTL_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return { email: '', requestedAt: 0, completed: false };
    }
    return {
      email: typeof parsed.email === 'string' ? parsed.email : '',
      requestedAt: parsed.requestedAt,
      completed: Boolean(parsed.completed),
    };
  } catch {
    return { email: '', requestedAt: 0, completed: false };
  }
}

function saveRecoveryState(state: PersistedRecovery) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

interface RecoveryState extends PersistedRecovery {
  requestSent: (email: string) => void;
  complete: () => void;
  syncFromStorage: () => void;
  clear: () => void;
}

const initial = loadRecoveryState();

// Only non-sensitive flow metadata (email, timestamp, completed) is stored in localStorage
// with a 30-minute TTL so new tabs and the waiting tab stay synchronized.
// Passwords, OTP codes, and email-link tokens are never persisted.
export const useRecoveryStore = create<RecoveryState>((set, get) => ({
  ...initial,
  requestSent: (email) => {
    const next: PersistedRecovery = { email, requestedAt: Date.now(), completed: false };
    saveRecoveryState(next);
    set(next);
  },
  complete: () => {
    const next: PersistedRecovery = {
      email: get().email,
      requestedAt: get().requestedAt || Date.now(),
      completed: true,
    };
    saveRecoveryState(next);
    set(next);
  },
  syncFromStorage: () => {
    set(loadRecoveryState());
  },
  clear: () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    set({ email: '', requestedAt: 0, completed: false });
  },
}));

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) {
      useRecoveryStore.getState().syncFromStorage();
    }
  });
}
