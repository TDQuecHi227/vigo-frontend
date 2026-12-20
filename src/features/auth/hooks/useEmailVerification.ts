import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { env } from '@/config/env';
import { authApi } from '../api/authApi';
import { useEmailVerificationStore } from '../stores/emailVerificationStore';
import type { VerifyEmailValues } from '../schemas/auth.schemas';

export function useVerificationCountdown(email: string) {
  const pendingEmail = useEmailVerificationStore(state => state.email);
  const requestedAt = useEmailVerificationStore(state => state.requestedAt);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (email.trim().toLowerCase() !== pendingEmail) return 0;
  return Math.min(60, Math.max(0, Math.ceil((requestedAt + 60_000 - now) / 1000)));
}

export function useVerifyEmail() {
  const clearPending = useEmailVerificationStore(state => state.clear);
  return useMutation({
    mutationFn: async ({ email, code }: VerifyEmailValues) => {
      if (env.ENABLE_MOCK) {
        if (code !== '123456') throw new Error('Mã dùng thử cho bản xem trước là 123456.');
        return;
      }
      await authApi.verifyEmail({ email: email.trim().toLowerCase(), code });
    },
    onSuccess: () => clearPending(),
  });
}

export function useResendVerification() {
  const requestAccepted = useEmailVerificationStore(state => state.requestAccepted);
  return useMutation({
    mutationFn: async (email: string) => {
      if (!env.ENABLE_MOCK) await authApi.resendVerification(email.trim().toLowerCase());
    },
    onSuccess: (_, email) => requestAccepted(email),
  });
}
