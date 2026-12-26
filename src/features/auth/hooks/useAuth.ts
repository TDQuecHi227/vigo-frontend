import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { env } from '@/config/env';
import { authApi } from '../api/authApi';
import { useAuthStore } from '../stores/authStore';
import { useEmailVerificationStore } from '../stores/emailVerificationStore';
import type { LoginValues, RegisterValues } from '../schemas/auth.schemas';
import type { AuthSession } from '../types/auth.types';

export function useCompleteLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);
  return (session: AuthSession) => {
    // A different account must never inherit cached data from the previous account.
    queryClient.clear();
    setSession(session);
    toast.success('Chào mừng bạn đến với ViGo!');
    const redirectPath = sessionStorage.getItem('vigo_post_login_redirect');
    sessionStorage.removeItem('vigo_post_login_redirect');
    const templateId = searchParams.get('template');
    const fallbackPath = templateId ? `/home?template=${encodeURIComponent(templateId)}` : '/home';
    const safeRedirect =
      redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//')
        ? redirectPath
        : fallbackPath;
    navigate(safeRedirect, { replace: true });
  };
}

export function useLogin() {
  const completeLogin = useCompleteLogin();
  return useMutation({
    mutationFn: async (values: LoginValues) => {
      if (env.ENABLE_MOCK) return null;
      return authApi.login(values);
    },
    onSuccess: (session) => {
      if (!session) { toast.info('Thông tin hợp lệ. Đây là bản xem trước, bạn chưa đăng nhập vào tài khoản thật.'); return; }
      completeLogin(session);
    },
  });
}

export function useRegister() {
  const navigate = useNavigate();
  const location = useLocation();
  const requestAccepted = useEmailVerificationStore(state => state.requestAccepted);
  return useMutation({
    mutationFn: async ({ displayName, email, password }: RegisterValues) => {
      if (env.ENABLE_MOCK) return null;
      return authApi.register({ displayName, email, password });
    },
    onSuccess: (user, values) => {
      requestAccepted(user?.email || values.email);
      navigate({ pathname: '/verify-email', search: location.search }, { replace: true, state: location.state });
    },
  });
}

export function useLogoutAction() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const logout = useAuthStore((state) => state.logout);

  return (redirectTo = '/') => {
    void authApi.logout().catch(() => undefined);
    logout();
    queryClient.clear();
    toast.success('Đã đăng xuất thành công!');
    navigate(redirectTo);
  };
}
