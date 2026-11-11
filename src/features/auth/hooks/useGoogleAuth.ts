import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { env } from '@/config/env';
import { getAuthError } from '../api/authApi';
import { startGoogleOAuth } from '../lib/googleOAuth';
import { useCompleteLogin } from './useAuth';

export function useGoogleAuth() {
  const controller = useRef<AbortController | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const completeLogin = useCompleteLogin();

  useEffect(() => () => { controller.current?.abort(); }, []);

  async function start() {
    if (controller.current) return;
    setError(null);
    if (env.ENABLE_MOCK) {
      toast.info('Đây là bản xem trước. Tắt chế độ xem trước để đăng nhập bằng tài khoản Google thật.');
      return;
    }
    const attempt = new AbortController();
    controller.current = attempt;
    setIsPending(true);
    try {
      // Open synchronously from the click to retain the browser's user activation.
      const session = await startGoogleOAuth(env.GOOGLE_AUTH_BASE_URL, attempt.signal);
      if (!attempt.signal.aborted) completeLogin(session);
    } catch (failure) {
      if (!attempt.signal.aborted) setError(getAuthError(failure));
    } finally {
      if (!attempt.signal.aborted) setIsPending(false);
      if (controller.current === attempt) controller.current = null;
    }
  }

  return { start, isPending, error };
}
