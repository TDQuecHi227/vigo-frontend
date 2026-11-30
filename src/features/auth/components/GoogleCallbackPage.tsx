import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi, getAuthError } from '../api/authApi';
import { useCompleteLogin } from '../hooks/useAuth';

export function GoogleCallbackPage() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code');
  const completeLogin = useCompleteLogin();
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
      <div className="min-h-screen flex items-center justify-center bg-canvas-bg px-4">
        <div className="w-full max-w-md rounded-2xl border border-border-default bg-surface-card p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-text-primary">Đăng nhập Google chưa hoàn tất</h1>
          <p className="mt-2 text-sm text-text-secondary">{displayError}</p>
          <Link
            to="/login"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:opacity-95"
          >
            Quay lại đăng nhập
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="min-h-screen flex items-center justify-center bg-canvas-bg px-4 text-sm text-text-secondary"
    >
      Đang hoàn tất đăng nhập Google…
    </div>
  );
}
