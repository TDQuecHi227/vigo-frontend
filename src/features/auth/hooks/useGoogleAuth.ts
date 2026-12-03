import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { env } from '@/config/env';
import { getAuthError } from '../api/authApi';
import { startGoogleOAuth } from '../lib/googleOAuth';

export function useGoogleAuth() {
  const [searchParams] = useSearchParams();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function start() {
    if (isPending) return;
    setError(null);
    if (env.ENABLE_MOCK) {
      toast.info('Đây là bản xem trước. Tắt chế độ xem trước để đăng nhập bằng tài khoản Google thật.');
      return;
    }
    const templateId = searchParams.get('template');
    if (templateId && !sessionStorage.getItem('vigo_post_login_redirect')) {
      sessionStorage.setItem('vigo_post_login_redirect', `/home?template=${encodeURIComponent(templateId)}`);
    }
    setIsPending(true);
    try {
      startGoogleOAuth(env.API_BASE_URL);
    } catch (failure) {
      setIsPending(false);
      setError(getAuthError(failure));
    }
  }

  return { start, isPending, error };
}
