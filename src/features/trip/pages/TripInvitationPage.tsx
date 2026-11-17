import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { MailOpen } from 'lucide-react';
export default function TripInvitationPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas-bg p-5">
      <section className="w-full max-w-md rounded-3xl border border-border-subtle bg-white p-8 text-center shadow-sm">
        <BrandLogo className="mb-8" />
        <MailOpen size={36} className="mx-auto text-brand-primary" />
        <h1 className="mt-5 text-xl font-extrabold">Lời mời chuyến đi</h1>
        <p className="mt-3 text-sm leading-7 text-text-secondary">
          Hiện chưa thể kiểm tra hoặc chấp nhận lời mời này. Hãy liên hệ người gửi để được hỗ trợ; bạn chưa được thêm vào chuyến đi.
        </p>
        <Link to="/home" className="auth-submit-link mt-6">Về trang chủ</Link>
      </section>
    </main>
  );
}
