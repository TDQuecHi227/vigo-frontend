import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { authApi, getAuthError } from '../api/authApi';
import { useCompleteLogin } from '../hooks/useAuth';
import { useGoogleAuth } from '../hooks/useGoogleAuth';

export function GoogleCallbackPage() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code');
  const completeLogin = useCompleteLogin();
  const google = useGoogleAuth();
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!code || startedRef.current) return;
    startedRef.current = true;

    authApi
      .exchangeGoogleCode(code)
      .then((session) => {
        completeLogin(session);
      })
      .catch((failure) => {
        setError(getAuthError(failure));
      });
  }, [code, completeLogin]);

  const displayError = !code ? 'Thiếu mã xác thực Google. Vui lòng thử lại.' : error;

  if (displayError) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-page px-4">
        <div className="w-full max-w-md rounded-3xl border border-border-subtle bg-card p-6 sm:p-8 text-center shadow-sm">
          <div className="mb-5 flex justify-center">
            <BrandLogo />
          </div>
          <h1 className="text-lg font-bold text-ink-primary">Đăng nhập Google chưa hoàn tất</h1>
          <p className="mt-2 text-sm text-ink-primary-secondary">{google.error ?? displayError}</p>
          <div className="mt-6 space-y-2.5">
            <Button
              type="button"
              variant="primary"
              className="w-full rounded-full"
              isLoading={google.isPending}
              onClick={() => void google.start()}
            >
              Thử đăng nhập Google lại
            </Button>
            <Link to="/login" className="auth-submit-link">
              Quay lại đăng nhập
            </Link>
          </div>
          <Link to="/support" className="auth-link mt-3 inline-flex min-h-11 items-center text-xs">
            Cần hỗ trợ?
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="min-h-dvh flex items-center justify-center bg-page px-4"
    >
      <div className="w-full max-w-sm rounded-3xl border border-border-subtle bg-card p-8 text-center shadow-sm space-y-4">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <div className="flex items-center justify-center gap-2.5 text-sm font-medium text-ink-primary-secondary">
          <Loader2 className="size-5 animate-spin text-ink-primary" aria-hidden="true" />
          <span>Đang hoàn tất đăng nhập Google…</span>
        </div>
      </div>
    </div>
  );
}
