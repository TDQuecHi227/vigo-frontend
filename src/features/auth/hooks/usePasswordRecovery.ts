import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { env } from '@/config/env';
import { authApi } from '../api/authApi';
import { useRecoveryStore } from '../stores/recoveryStore';
import { useAuthStore } from '../stores/authStore';

export function useRecoveryCountdown() {
  const requestedAt = useRecoveryStore((state) => state.requestedAt);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return Math.max(0, Math.ceil((requestedAt + 60_000 - now) / 1000));
}

export function useRequestRecovery() {
  const navigate = useNavigate();
  const location = useLocation();
  const requestSent = useRecoveryStore((state) => state.requestSent);
  return useMutation({
    mutationFn: async (email: string) => { if (!env.ENABLE_MOCK) await authApi.forgotPassword(email); },
    onSuccess: (_, email) => {
      requestSent(email);
      navigate({ pathname: '/forgot-password/step-2', search: location.search }, { state: location.state });
    },
  });
}

export function useResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const complete = useRecoveryStore((state) => state.complete);
  return useMutation({
    mutationFn: async ({ token, password }: { token: string; password: string }) => {
      if (!env.ENABLE_MOCK) await authApi.resetPassword(token, password);
    },
    onSuccess: () => {
      if (!env.ENABLE_MOCK) { useAuthStore.getState().clearAuth(); queryClient.clear(); }
      complete();
      navigate({ pathname: '/forgot-password/step-3', search: location.search }, { replace: true, state: location.state });
    },
  });
}

export function useEmailToken() {
  // The backend places the token in the fragment, so it never reaches HTTP logs.
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  useEffect(() => {
    if (token) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }, [token]);
  return token;
}
