import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { Check, Mail, ShieldCheck } from 'lucide-react';
import { ModalDialogLayout } from '@/layouts/ModalDialogLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { OtpInput } from '@/components/ui/OtpInput';
import { env } from '@/config/env';
import { getAuthError } from '../api/authApi';
import { useResendVerification, useVerificationCountdown, useVerifyEmail } from '../hooks/useEmailVerification';
import { verifyEmailSchema, type VerifyEmailValues } from '../schemas/auth.schemas';
import { useEmailVerificationStore } from '../stores/emailVerificationStore';
import { FormMessage } from './FormMessage';

export function VerifyEmailModal() {
  const location = useLocation();
  const pendingEmail = useEmailVerificationStore(state => state.email);
  const verification = useVerifyEmail();
  const resend = useResendVerification();
  const { register, control, handleSubmit, getValues, trigger, resetField, formState: { errors } } = useForm<VerifyEmailValues>({
    resolver: zodResolver(verifyEmailSchema), mode: 'onTouched', defaultValues: { email: pendingEmail, code: '' },
  });
  const email = useWatch({ control, name: 'email', defaultValue: pendingEmail });
  const cooldown = useVerificationCountdown(email);
  const isPending = verification.isPending || resend.isPending;
  const navigationState = location.state as { returnTo?: string; email?: string } | null;

  function clearFeedback() {
    verification.reset();
    resend.reset();
  }

  return (
    <ModalDialogLayout
      title={verification.isSuccess ? (env.ENABLE_MOCK ? 'Hoàn tất bản xem trước!' : 'Email đã được xác minh!') : 'Xác minh email của bạn'}
      description={verification.isSuccess
        ? (env.ENABLE_MOCK ? 'Không có tài khoản thật nào được kích hoạt.' : 'Tài khoản đã sẵn sàng. Đăng nhập để bắt đầu hành trình cùng ViGo.')
        : 'Nhập mã 6 chữ số trong email để hoàn tất đăng ký tài khoản.'}
      beforeHeading={(
        <div className="mb-4 flex justify-center" aria-hidden="true">
          <span className={`grid size-16 place-items-center rounded-full ${verification.isSuccess ? 'bg-status-success-bg text-status-success' : 'bg-aqua-mist text-deep-teal'}`}>
            {verification.isSuccess ? <Check size={30} /> : <ShieldCheck size={30} />}
          </span>
        </div>
      )}
    >
      {verification.isSuccess ? (
        <Link
          to={{ pathname: '/login', search: location.search }}
          state={{ ...navigationState, email: verification.variables?.email.trim().toLowerCase() }}
          className="auth-submit-link"
        >Đăng nhập ngay</Link>
      ) : (
        <>
          <form noValidate className="space-y-5" onSubmit={handleSubmit(values => verification.mutate(values))}>
            <Input
              label="Email đã đăng ký" type="email" autoComplete="email" placeholder="ban@example.com"
              leadingIcon={<Mail size={18} />} error={errors.email?.message} disabled={isPending}
              {...register('email', { onChange: clearFeedback })}
            />
            <Controller
              name="code" control={control}
              render={({ field }) => (
                <OtpInput value={field.value} disabled={isPending} error={errors.code?.message}
                  onChange={value => { field.onChange(value); verification.reset(); }} />
              )}
            />
            <p className="text-xs leading-5 text-text-secondary">Mã có hiệu lực 10 phút. Sau 5 lần nhập sai, bạn cần yêu cầu mã mới. Nhớ kiểm tra cả thư mục thư rác.</p>
            {env.ENABLE_MOCK && <FormMessage info>Bản xem trước: mã dùng thử là 123456. Không gửi email hay kích hoạt tài khoản thật.</FormMessage>}
            {verification.isError && <FormMessage>{getAuthError(verification.error)}</FormMessage>}
            <Button type="submit" variant="auth" className="w-full" isLoading={verification.isPending} disabled={resend.isPending}>Xác minh email</Button>
          </form>

          <div className="mt-4 space-y-3 border-t border-border-subtle pt-3 text-center">
            <p className="text-xs text-text-secondary">Chưa nhận được mã?</p>
            <Button type="button" variant="secondary" className="w-full" isLoading={resend.isPending} disabled={cooldown > 0 || verification.isPending}
              onClick={async () => {
                if (!await trigger('email')) return;
                verification.reset();
                resend.mutate(getValues('email'), { onSuccess: () => resetField('code') });
              }}>
              {cooldown > 0 ? `Gửi lại mã sau ${cooldown}s` : 'Gửi lại mã xác nhận'}
            </Button>
            {resend.isError && <FormMessage>{getAuthError(resend.error)}</FormMessage>}
            {resend.isSuccess && <FormMessage info>{env.ENABLE_MOCK
              ? 'Đã làm mới mã dùng thử cho bản xem trước.'
              : 'Đã tiếp nhận yêu cầu. Nếu tài khoản đủ điều kiện, mã mới sẽ được gửi qua email. Vui lòng kiểm tra hộp thư.'}</FormMessage>}
          </div>
        </>
      )}

      <div className="mt-4 flex items-center justify-center gap-4 text-xs">
        {!verification.isSuccess && <>
          <Link to={{ pathname: '/login', search: location.search }} state={navigationState} className="auth-link flex min-h-11 items-center">Quay lại đăng nhập</Link>
          <span aria-hidden="true" className="text-border-subtle">•</span>
        </>}
        <Link to="/support" className="auth-link flex min-h-11 items-center">Cần hỗ trợ?</Link>
      </div>
    </ModalDialogLayout>
  );
}
