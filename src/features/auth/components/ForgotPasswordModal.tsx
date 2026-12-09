import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { ModalDialogLayout } from '@/layouts/ModalDialogLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { env } from '@/config/env';
import { emailSchema, type EmailValues } from '../schemas/auth.schemas';
import { getAuthError } from '../api/authApi';
import { useRequestRecovery } from '../hooks/usePasswordRecovery';
import { useRecoveryStore } from '../stores/recoveryStore';
import { FormMessage } from './FormMessage';
import { RecoveryProgress } from './RecoveryProgress';

export function ForgotPasswordModal() {
  const location = useLocation();
  const email = useRecoveryStore((state) => state.email);
  const { register, handleSubmit, formState: { errors } } = useForm<EmailValues>({ resolver: zodResolver(emailSchema), mode: 'onTouched', defaultValues: { email } });
  const recovery = useRequestRecovery();
  return (
    <ModalDialogLayout title="Quên mật khẩu?" description="Đừng lo, chúng mình sẽ giúp bạn quay lại hành trình." beforeHeading={<RecoveryProgress step={1} />}>
      <form noValidate onSubmit={handleSubmit(({ email: value }) => recovery.mutate(value))} className="space-y-5">
        <Input label="Email đã đăng ký" type="email" autoComplete="email" placeholder="ban@example.com" leadingIcon={<Mail size={18} />} helperText={env.ENABLE_MOCK ? 'Nhập email bất kỳ để xem trước bước nhập mã xác nhận.' : 'Chúng mình sẽ gửi liên kết đặt lại mật khẩu đến email này.'} error={errors.email?.message} disabled={recovery.isPending} {...register('email')} />
        {recovery.isError && <FormMessage>{getAuthError(recovery.error)}</FormMessage>}
        <Button type="submit" variant="auth" className="w-full" isLoading={recovery.isPending}>{env.ENABLE_MOCK ? 'Gửi mã xác nhận' : 'Gửi liên kết xác nhận'}</Button>
      </form>
      <div className="mt-4 flex items-center justify-center gap-4 text-xs">
        <Link to={{ pathname: '/login', search: location.search }} state={location.state} className="auth-link flex min-h-11 items-center justify-center">Quay lại đăng nhập</Link>
        <span aria-hidden="true" className="text-border-subtle">•</span>
        <Link to="/support" className="auth-link flex min-h-11 items-center justify-center">Cần hỗ trợ?</Link>
      </div>
    </ModalDialogLayout>
  );
}
