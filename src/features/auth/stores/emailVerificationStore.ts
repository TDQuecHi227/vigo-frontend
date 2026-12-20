import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface EmailVerificationState {
  email: string;
  requestedAt: number;
  continueWithEmail: (email: string) => void;
  requestAccepted: (email: string) => void;
  clear: () => void;
}

// Keep the destination and resend deadline across reloads in this tab.
// Passwords, OTPs and authentication tokens never enter this store.
export const useEmailVerificationStore = create<EmailVerificationState>()(persist(
  (set) => ({
    email: '',
    requestedAt: 0,
    continueWithEmail: (value) => set((state) => {
      const email = value.trim().toLowerCase();
      return { email, requestedAt: state.email === email ? state.requestedAt : 0 };
    }),
    requestAccepted: (value) => set({ email: value.trim().toLowerCase(), requestedAt: Date.now() }),
    clear: () => set({ email: '', requestedAt: 0 }),
  }),
  { name: 'vigo_email_verification', storage: createJSONStorage(() => sessionStorage) },
));
