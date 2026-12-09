import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { Check, CircleAlert, Loader2, Mail, MailCheck } from 'lucide-react';
import { ModalDialogLayout } from '@/layouts/ModalDialogLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { env } from '@/config/env';
import { cn } from '@/utils/cn';
import { authApi, getAuthError } from '../api/authApi';
import { useEmailToken } from '../hooks/usePasswordRecovery';
import { emailSchema, type EmailValues } from '../schemas/auth.schemas';
import { FormMessage } from './FormMessage';

export function VerifyEmailModal() {
  const location = useLocation();
  const token = useEmailToken();
  const autoTriggeredRef = useRef(false);
  const [showResendOverride, setShowResendOverride] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const verification = useMutation({
    mutationFn: async () => {
      if (!env.ENABLE_MOCK) await authApi.verifyEmail(token);
    },
  });

  const resend = useMutation({
    mutationFn: async (email: string) => {
      if (!env.ENABLE_MOCK) await authApi.resendVerification(email);
    },
    onSuccess: () => {
      setCooldown(60);
    },
  });

  const { register, handleSubmit, formState: { errors } } = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    mode: 'onTouched',
  });

  const triggerVerify = verification.mutate;
  useEffect(() => {
    if (!token || autoTriggeredRef.current) return;
    autoTriggeredRef.current = true;
    triggerVerify();
  }, [token, triggerVerify]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const isErrorState = (!token || verification.isError) && !verification.isSuccess;
  const showResendForm = !verification.isSuccess && (!token || (verification.isError && showResendOverride));

  return (
    <ModalDialogLayout
      title={verification.isSuccess ? (env.ENABLE_MOCK ? 'Hoàn tất bản xem trước!' : 'Email đã được xác minh!') : 'Xác minh email của bạn'}
      description={
        verification.isSuccess
          ? (env.ENABLE_MOCK ? 'Không có thay đổi nào với tài khoản thật của bạn.' : 'Bạn đã sẵn sàng bắt đầu hành trình cùng ViGo.')
          : verification.isPending
            ? 'Hệ thống đang xác thực liên kết của bạn…'
            : 'Xác nhận email này để hoàn tất đăng ký tài khoản.'
      }
    >
      <div className="mb-5 flex justify-center">
        <span
          className={cn(
            'grid size-16 place-items-center rounded-full',
            verification.isSuccess
              ? 'bg-status-success-bg text-status-success'
              : isErrorState
                ? 'bg-status-danger-bg text-status-danger'
                : 'bg-brand-primary-light text-brand-primary-dark'
          )}
        >
          {verification.isSuccess ? (
            <Check size={30} aria-hidden="true" />
          ) : verification.isPending ? (
            <Loader2 size={28} className="animate-spin" aria-hidden="true" />
          ) : isErrorState ? (
            <CircleAlert size={30} aria-hidden="true" />
          ) : (
            <MailCheck size={30} aria-hidden="true" />
          )}
        </span>
      </div>

      {verification.isPending && (
        <p role="status" className="mb-4 text-center text-xs text-text-secondary">
          Đang xác minh email của bạn…
        </p>
      )}

      {!token && (
        <div className="mb-4">
          <FormMessage>Liên kết chưa có mã xác minh. Bạn có thể mở lại liên kết trong email hoặc gửi lại email xác minh mới bên dưới.</FormMessage>
        </div>
      )}

      {verification.isError && token && (
        <div className="mb-4 space-y-3">
          <FormMessage>{getAuthError(verification.error)}</FormMessage>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => verification.mutate()}
            isLoading={verification.isPending}
          >
            Thử xác minh lại
          </Button>
          {!showResendOverride && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowResendOverride(true)}
                className="auth-link inline-flex min-h-11 items-center text-xs cursor-pointer"
              >
                Hoặc gửi lại email xác minh mới
              </button>
            </div>
          )}
        </div>
      )}

      {showResendForm && (
        <form
          noValidate
          onSubmit={handleSubmit(({ email }) => resend.mutate(email))}
          className="mt-4 space-y-3 border-t border-border-subtle pt-4"
        >
          <Input
            label="Gửi lại email xác minh"
            type="email"
            autoComplete="email"
            placeholder="ban@example.com"
            leadingIcon={<Mail size={18} />}
            error={errors.email?.message}
            disabled={resend.isPending}
            {...register('email')}
          />
          {resend.isError && <FormMessage>{getAuthError(resend.error)}</FormMessage>}
          {resend.isSuccess && (
            <FormMessage info>
              {env.ENABLE_MOCK
                ? 'Chế độ xem trước: đã giả lập gửi lại email xác minh.'
                : 'Đã gửi lại email xác minh. Vui lòng kiểm tra hộp thư (kể cả mục thư rác).'}
            </FormMessage>
          )}
          <Button
            type="submit"
            variant="auth"
            className="w-full"
            disabled={cooldown > 0}
            isLoading={resend.isPending}
          >
            {cooldown > 0 ? `Gửi lại sau ${cooldown}s` : 'Gửi lại email xác minh'}
          </Button>
        </form>
      )}

      {verification.isSuccess && (
        <Link to={{ pathname: '/login', search: location.search }} state={location.state} className="auth-submit-link mt-2">
          Đăng nhập ngay
        </Link>
      )}

      <div className="mt-4 flex items-center justify-center gap-4 text-xs">
        {!verification.isSuccess && (
          <>
            <Link to={{ pathname: '/login', search: location.search }} state={location.state} className="auth-link flex min-h-11 items-center justify-center">
              Quay lại đăng nhập
            </Link>
            <span aria-hidden="true" className="text-border-subtle">•</span>
          </>
        )}
        <Link to="/support" className="auth-link flex min-h-11 items-center justify-center">
          Cần hỗ trợ?
        </Link>
      </div>
    </ModalDialogLayout>
  );
}
