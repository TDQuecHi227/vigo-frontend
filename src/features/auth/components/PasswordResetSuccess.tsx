import { Link, Navigate, useLocation } from 'react-router-dom';
import { Check, ShieldCheck } from 'lucide-react';
import { ModalDialogLayout } from '@/layouts/ModalDialogLayout';
import { env } from '@/config/env';
import { useRecoveryStore } from '../stores/recoveryStore';
import { RecoveryProgress } from './RecoveryProgress';

export function PasswordResetSuccess() {
  const location = useLocation();
  const completed = useRecoveryStore((state) => state.completed);
  const clear = useRecoveryStore((state) => state.clear);
  if (!completed) return <Navigate to={{ pathname: '/forgot-password/step-1', search: location.search }} state={location.state} replace />;
  return (
    <ModalDialogLayout title={env.ENABLE_MOCK ? 'Hoàn tất bản xem trước!' : 'Mật khẩu đã được cập nhật!'} description={env.ENABLE_MOCK ? 'Bạn đã đi qua đầy đủ 3 bước khôi phục tài khoản. Mật khẩu thật chưa được thay đổi.' : 'Mọi thứ đã sẵn sàng. Đăng nhập lại để tiếp tục hành trình cùng bạn bè.'} beforeHeading={<RecoveryProgress step={3} />}>
      <div className="relative mx-auto mb-7 mt-1 grid size-24 place-items-center rounded-full bg-status-success-bg">
        <span className="grid size-16 place-items-center rounded-full bg-status-success text-white"><Check size={34} strokeWidth={2.5} aria-hidden="true" /></span>
        <span aria-hidden="true" className="absolute -left-2 top-3 size-2 rounded-full bg-brand-cta" /><span aria-hidden="true" className="absolute -right-1 bottom-4 size-1.5 rounded-full bg-brand-primary" /><span aria-hidden="true" className="absolute -right-3 top-1 h-3 w-1 rotate-45 rounded-full bg-status-success-border" />
      </div>
      <div className="mb-6 flex gap-3 rounded-xl border border-status-success-border bg-status-success-bg px-4 py-3.5 text-xs leading-5 text-brand-primary-dark">
        <ShieldCheck size={20} className="shrink-0" aria-hidden="true" />
        <div><p className="mb-0.5 font-bold">An toàn cho tài khoản của bạn</p><p>{env.ENABLE_MOCK ? 'Đây là trạng thái thành công của giao diện, không tác động đến tài khoản thật.' : 'Các phiên đăng nhập cũ đã được kết thúc. Hãy sử dụng mật khẩu mới khi đăng nhập.'}</p></div>
      </div>
      <Link to={{ pathname: '/login', search: location.search }} state={location.state} onClick={clear} className="auth-submit-link">Quay lại đăng nhập</Link>
    </ModalDialogLayout>
  );
}
