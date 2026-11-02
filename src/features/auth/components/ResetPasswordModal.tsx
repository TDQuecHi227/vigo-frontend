import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, LockKeyhole, MailCheck } from 'lucide-react';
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
  const token = useEmailToken();
  const email = useRecoveryStore((state) => state.email);
  const countdown = useRecoveryCountdown();
  const resend = useRequestRecovery();
  const reset = useResetPassword();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const { register, control, handleSubmit, formState: { errors } } = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema), mode: 'onTouched', defaultValues: { password: '', confirmPassword: '' } });
  const password = useWatch({ control, name: 'password' });

  if (!token && !email) return <Navigate to="/forgot-password/step-1" replace />;

  const waitingForLink = !env.ENABLE_MOCK && !token;
  const description = waitingForLink
    ? <>Nếu tài khoản đủ điều kiện, liên kết khôi phục sẽ được gửi đến <strong className="break-all font-semibold text-text-body">{email}</strong>.</>
    : env.ENABLE_MOCK
      ? <>Nhập mã xác nhận dành cho bản xem trước, rồi tạo mật khẩu mới.</>
      : 'Tạo một mật khẩu mới để bảo vệ những hành trình của bạn.';

  return (
    <ModalDialogLayout title={waitingForLink ? 'Kiểm tra hộp thư của bạn' : 'Đặt lại mật khẩu'} description={description} beforeHeading={<><RecoveryProgress step={2} />{waitingForLink && <div className="mb-4 flex justify-center"><span className="grid size-16 place-items-center rounded-full bg-brand-primary-light text-brand-primary-dark"><MailCheck size={30} /></span></div>}</>}>
      {waitingForLink ? <FormMessage info>Mở liên kết trong email để tiếp tục. Liên kết có hiệu lực 15 phút và chỉ dùng một lần. Bạn nhớ kiểm tra cả thư mục thư rác nhé.</FormMessage> : (
        <form noValidate className="space-y-5" onSubmit={handleSubmit((values) => {
          if (env.ENABLE_MOCK && code !== '123456') { setCodeError('Mã xem trước gồm 6 chữ số: 123456.'); return; }
          reset.mutate({ token, password: values.password });
        })}>
          <fieldset disabled={reset.isPending} className="min-w-0 space-y-4">
            {env.ENABLE_MOCK && <div className="space-y-2"><OtpInput value={code} onChange={(value) => { setCode(value); setCodeError(''); }} error={codeError} /><p className="text-[11px] text-text-secondary">Mã dùng thử: <span className="font-semibold tracking-widest">123456</span>. Không có email thật được gửi.</p></div>}
            <Input label="Mật khẩu mới" isPassword autoComplete="new-password" placeholder="Tạo mật khẩu mới" leadingIcon={<LockKeyhole size={18} />} error={errors.password?.message} {...register('password')} />
            <PasswordStrength password={password} />
            <Input label="Nhập lại mật khẩu mới" isPassword autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" leadingIcon={<LockKeyhole size={18} />} error={errors.confirmPassword?.message} {...register('confirmPassword')} />
          </fieldset>
          {reset.isError && <FormMessage>{getAuthError(reset.error)}</FormMessage>}
          <Button type="submit" variant="auth" className="w-full" isLoading={reset.isPending} rightIcon={<ArrowRight size={17} />}>Cập nhật mật khẩu</Button>
        </form>
      )}
      {!token && <div className="mt-4 space-y-3 text-center">
        <p className="text-xs text-text-secondary">Chưa nhận được {env.ENABLE_MOCK ? 'mã' : 'email'}? <button type="button" className="auth-link min-h-11 disabled:cursor-not-allowed disabled:text-text-secondary disabled:no-underline" disabled={countdown > 0 || resend.isPending || reset.isPending} onClick={() => resend.mutate(email)}>{resend.isPending ? 'Đang gửi…' : countdown > 0 ? `Gửi lại sau ${countdown}s` : 'Gửi lại'}</button></p>
        {resend.isError && <FormMessage>{getAuthError(resend.error)}</FormMessage>}
        {resend.isSuccess && <p role="status" className="text-xs text-brand-primary-dark">{env.ENABLE_MOCK ? 'Đã làm mới mã xem trước.' : 'Đã tiếp nhận yêu cầu. Vui lòng kiểm tra hộp thư.'}</p>}
      </div>}
      <Link to="/forgot-password/step-1" className="auth-link mt-3 flex min-h-11 items-center justify-center gap-2 text-xs"><ArrowLeft size={14} />{token ? 'Yêu cầu liên kết mới' : 'Sử dụng email khác'}</Link>
    </ModalDialogLayout>
  );
}
