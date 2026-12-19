import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { LockKeyhole, Mail } from 'lucide-react';
import { ModalDialogLayout } from '@/layouts/ModalDialogLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { loginSchema, type LoginValues } from '../schemas/auth.schemas';
import { useLogin } from '../hooks/useAuth';
import { getAuthError, getAuthErrorCode } from '../api/authApi';
import { useEmailVerificationStore } from '../stores/emailVerificationStore';
import { FormMessage } from './FormMessage';
import { SocialLoginButtons } from './SocialLoginButtons';
import { useGoogleAuth } from '../hooks/useGoogleAuth';

export function LoginModal() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const templateId = searchParams.get('template');
  const registerTo = templateId ? `/register?template=${encodeURIComponent(templateId)}` : '/register';
  const { register, handleSubmit, formState: { errors } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), mode: 'onTouched', defaultValues: { email: (location.state as { email?: string } | null)?.email || '', password: '' } });
  const login = useLogin();
  const continueWithEmail = useEmailVerificationStore(state => state.continueWithEmail);
  const google = useGoogleAuth();
  const isPending = login.isPending || google.isPending;
  return (
    <ModalDialogLayout title="Chào mừng bạn trở lại!" description="Đăng nhập để tiếp tục những hành trình cùng nhau.">
      <SocialLoginButtons onGoogleClick={google.start} isGoogleLoading={google.isPending} disabled={login.isPending} />
      {google.error && <div className="mb-4"><FormMessage>{google.error}</FormMessage></div>}
      {google.isPending && <p role="status" className="mb-4 text-center text-xs text-text-secondary">Đang chuyển đến trang đăng nhập Google…</p>}
      <form onSubmit={handleSubmit((values) => login.mutate(values))} noValidate className="space-y-4">
        <fieldset disabled={isPending} className="min-w-0 space-y-4">
          <Input label="Email" type="email" autoComplete="email" placeholder="ban@example.com" leadingIcon={<Mail size={18} />} error={errors.email?.message} {...register('email')} />
          <div>
            <Input label="Mật khẩu" isPassword autoComplete="current-password" placeholder="Nhập mật khẩu của bạn" leadingIcon={<LockKeyhole size={18} />} error={errors.password?.message} {...register('password')} />
            <div className="mt-1 text-right"><Link className="auth-link inline-flex min-h-11 items-center text-xs" to={{ pathname: '/forgot-password/step-1', search: location.search }} state={location.state}>Quên mật khẩu?</Link></div>
          </div>
        </fieldset>
        {login.isError && <FormMessage>
          {getAuthError(login.error)}
          {getAuthErrorCode(login.error) === 'EMAIL_NOT_VERIFIED' && (
            <Link
              to={{ pathname: '/verify-email', search: location.search }}
              state={location.state}
              onClick={() => continueWithEmail(login.variables?.email || '')}
              className="auth-link mt-1 flex min-h-11 items-center font-semibold"
            >
              Tiếp tục xác minh email
            </Link>
          )}
        </FormMessage>}
        <Button type="submit" variant="auth" className="w-full" isLoading={login.isPending} disabled={google.isPending}>Đăng nhập</Button>
      </form>
      <p className="mt-2 text-center text-xs text-text-secondary">Chưa có tài khoản? <Link className="auth-link inline-flex min-h-11 items-center" to={registerTo} state={location.state}>Đăng ký ngay</Link></p>
    </ModalDialogLayout>
  );
}
