import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { ModalDialogLayout } from '@/layouts/ModalDialogLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { OtpInput } from '@/components/ui/OtpInput';
import { env } from '@/config/env';
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas/auth.schemas';
import { getAuthError } from '../api/authApi';
import { useEmailToken, useRecoveryCountdown, useRequestRecovery, useResetPassword } from '../hooks/usePasswordRecovery';
import { useRecoveryStore } from '../stores/recoveryStore';
import { FormMessage } from './FormMessage';
import { PasswordStrength } from './PasswordStrength';
import { RecoveryProgress } from './RecoveryProgress';

export function ResetPasswordModal() {
  const location = useLocation();
  const token = useEmailToken();
  const email = useRecoveryStore((state) => state.email);
  const completed = useRecoveryStore((state) => state.completed);
  const countdown = useRecoveryCountdown();
  const resend = useRequestRecovery();
  const reset = useResetPassword();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const { register, control, handleSubmit, formState: { errors } } = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema), mode: 'onTouched', defaultValues: { password: '', confirmPassword: '' } });
  const password = useWatch({ control, name: 'password', defaultValue: '' });

  if (!token && completed) return <Navigate to={{ pathname: '/forgot-password/step-3', search: location.search }} state={location.state} replace />;
  if (!token && !email) return <Navigate to={{ pathname: '/forgot-password/step-1', search: location.search }} state={location.state} replace />;

  const waitingForLink = !env.ENABLE_MOCK && !token;
  const description = waitingForLink
    ? <>Nếu tài khoản đủ điều kiện, liên kết khôi phục sẽ được gửi đến <strong className="break-all font-semibold text-text-ink-primary">{email}</strong>.</>
    : env.ENABLE_MOCK
      ? <>Nhập mã xác nhận dành cho bản xem trước, rồi tạo mật khẩu mới.</>
      : 'Tạo một mật khẩu mới để bảo vệ những hành trình của bạn.';

  return (
    <ModalDialogLayout title={waitingForLink ? 'Kiểm tra hộp thư của bạn' : 'Đặt lại mật khẩu'} description={description} beforeHeading={<RecoveryProgress step={2} />}>
      {waitingForLink ? <FormMessage info>Mở liên kết trong email để tiếp tục (có thể mở trên tab mới). Liên kết có hiệu lực 15 phút và chỉ dùng một lần. Bạn nhớ kiểm tra cả thư mục thư rác nhé.</FormMessage> : (
        <form noValidate className="space-y-5" onSubmit={handleSubmit((values) => {
          if (env.ENABLE_MOCK && code !== '123456') { setCodeError('Mã xem trước gồm 6 chữ số: 123456.'); return; }
          reset.mutate({ token, password: values.password });
        })}>
          <fieldset disabled={reset.isPending} className="min-w-0 space-y-4">
            {env.ENABLE_MOCK && <div className="space-y-2"><OtpInput value={code} onChange={(value) => { setCode(value); setCodeError(''); }} error={codeError} /><p className="text-[11px] text-text-ink-secondary">Mã dùng thử: <span className="font-semibold tracking-widest">123456</span>. Không có email thật được gửi.</p></div>}
            <Input label="Mật khẩu mới" isPassword autoComplete="new-password" placeholder="Tạo mật khẩu mới" leadingIcon={<LockKeyhole size={18} />} error={errors.password?.message} {...register('password')} />
            {password.length > 0 && <PasswordStrength password={password} />}
            <Input label="Nhập lại mật khẩu mới" isPassword autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" leadingIcon={<LockKeyhole size={18} />} error={errors.confirmPassword?.message} {...register('confirmPassword')} />
          </fieldset>
          {reset.isError && <FormMessage>{getAuthError(reset.error)}</FormMessage>}
          <Button type="submit" variant="auth" className="w-full" isLoading={reset.isPending}>Cập nhật mật khẩu</Button>
        </form>
      )}
      {!token && <div className="mt-4 space-y-3 text-center">
        <p className="text-xs text-text-ink-secondary">Chưa nhận được {env.ENABLE_MOCK ? 'mã' : 'email'}? <button type="button" className="auth-link min-h-11 disabled:cursor-not-allowed disabled:text-text-ink-secondary disabled:no-underline" disabled={countdown > 0 || resend.isPending || reset.isPending} onClick={() => resend.mutate(email)}>{resend.isPending ? 'Đang gửi…' : countdown > 0 ? `Gửi lại sau ${countdown}s` : 'Gửi lại'}</button></p>
        {resend.isError && <FormMessage>{getAuthError(resend.error)}</FormMessage>}
        {resend.isSuccess && <p role="status" className="text-xs text-ink-primary-active">{env.ENABLE_MOCK ? 'Đã làm mới mã xem trước.' : 'Đã tiếp nhận yêu cầu. Vui lòng kiểm tra hộp thư.'}</p>}
      </div>}
      <div className="mt-3 flex items-center justify-center gap-4 text-xs">
        <Link to={{ pathname: '/forgot-password/step-1', search: location.search }} state={location.state} className="auth-link flex min-h-11 items-center justify-center">{token ? 'Yêu cầu liên kết mới' : 'Sử dụng email khác'}</Link>
        <span aria-hidden="true" className="text-border-subtle">•</span>
        <Link to="/support" className="auth-link flex min-h-11 items-center justify-center">Cần hỗ trợ?</Link>
      </div>
    </ModalDialogLayout>
  );
}
