import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from 'lucide-react';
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
  const email = useRecoveryStore((state) => state.email);
  const { register, handleSubmit, formState: { errors } } = useForm<EmailValues>({ resolver: zodResolver(emailSchema), mode: 'onTouched', defaultValues: { email } });
  const recovery = useRequestRecovery();
  return (
    <ModalDialogLayout title="Quên mật khẩu?" description="Đừng lo, chúng mình sẽ giúp bạn quay lại hành trình." beforeHeading={<><RecoveryProgress step={1} /><div className="mb-4 flex justify-center"><span className="grid size-16 place-items-center rounded-full bg-sky-50 text-brand-link"><ShieldCheck size={30} strokeWidth={1.5} /></span></div></>}>
      <form noValidate onSubmit={handleSubmit(({ email: value }) => recovery.mutate(value))} className="space-y-5">
        <Input label="Email đã đăng ký" type="email" autoComplete="email" placeholder="ban@example.com" leadingIcon={<Mail size={18} />} helperText={env.ENABLE_MOCK ? 'Nhập email bất kỳ để xem trước bước nhập mã xác nhận.' : 'Chúng mình sẽ gửi liên kết đặt lại mật khẩu đến email này.'} error={errors.email?.message} disabled={recovery.isPending} {...register('email')} />
        {recovery.isError && <FormMessage>{getAuthError(recovery.error)}</FormMessage>}
        <Button type="submit" variant="auth" className="w-full" isLoading={recovery.isPending} rightIcon={<ArrowRight size={17} />}>{env.ENABLE_MOCK ? 'Gửi mã xác nhận' : 'Gửi liên kết xác nhận'}</Button>
      </form>
      <Link to="/login" className="auth-link mt-4 flex min-h-11 items-center justify-center gap-2 text-xs"><ArrowLeft size={14} />Quay lại đăng nhập</Link>
    </ModalDialogLayout>
  );
}
