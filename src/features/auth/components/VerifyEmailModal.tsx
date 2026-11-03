import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Check, MailCheck } from 'lucide-react';
import { ModalDialogLayout } from '@/layouts/ModalDialogLayout';
import { Button } from '@/components/ui/Button';
import { env } from '@/config/env';
import { authApi, getAuthError } from '../api/authApi';
import { useEmailToken } from '../hooks/usePasswordRecovery';
import { FormMessage } from './FormMessage';

export function VerifyEmailModal() {
  const token = useEmailToken();
  const verification = useMutation({ mutationFn: async () => { if (!env.ENABLE_MOCK) await authApi.verifyEmail(token); } });
  return (
    <ModalDialogLayout title={verification.isSuccess ? (env.ENABLE_MOCK ? 'Hoàn tất bản xem trước!' : 'Email đã được xác minh!') : 'Xác minh email của bạn'} description={verification.isSuccess ? (env.ENABLE_MOCK ? 'Không có thay đổi nào với tài khoản thật của bạn.' : 'Bạn đã sẵn sàng bắt đầu hành trình cùng ViGo.') : 'Xác nhận email này để hoàn tất đăng ký tài khoản.'}>
      <div className="mb-5 flex justify-center"><span className="grid size-16 place-items-center rounded-full bg-brand-primary-light text-brand-primary-dark">{verification.isSuccess ? <Check size={30} /> : <MailCheck size={30} />}</span></div>
      {!token && <FormMessage>Liên kết chưa có mã xác minh. Vui lòng mở lại liên kết trong email đăng ký.</FormMessage>}
      {verification.isError && <div className="mb-4"><FormMessage>{getAuthError(verification.error)}</FormMessage></div>}
      {token && !verification.isSuccess && <Button variant="auth" className="w-full" onClick={() => verification.mutate()} isLoading={verification.isPending}>Xác minh email</Button>}
      <Link to="/login" className="auth-link mt-4 flex min-h-11 items-center justify-center text-xs">Quay lại đăng nhập</Link>
    </ModalDialogLayout>
  );
}
