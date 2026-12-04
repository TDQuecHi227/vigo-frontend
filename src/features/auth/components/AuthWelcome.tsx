import { Link, Outlet } from 'react-router-dom';
import { ArrowRight, Check, LogOut, MapPin, Route, UsersRound } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { env } from '@/config/env';
import journeyIllustration from '@/assets/images/auth-journey.svg';
import { useAuthStore } from '../stores/authStore';
import { useLogout } from '../hooks/useAuth';
import { getAuthError } from '../api/authApi';
import { FormMessage } from './FormMessage';

export function AuthWelcome() {
  const user = useAuthStore((state) => state.user);
  const logout = useLogout();
  return (
    <>
      <div className="min-h-dvh bg-canvas-bg">
        {env.ENABLE_MOCK && <div role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs leading-5 text-amber-900">Chế độ xem trước giao diện · Không tạo tài khoản, gửi email hay thay đổi mật khẩu thật.</div>}
        <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-6 sm:px-10 lg:px-12">
          <BrandLogo />
          <nav aria-label="Tài khoản" className="flex items-center gap-3 sm:gap-6">
            {user ? <Button variant="ghost" size="sm" isLoading={logout.isPending} onClick={() => logout.mutate()} leftIcon={<LogOut size={15} />}>Đăng xuất</Button> : <><Link to="/login" className="auth-link flex min-h-11 items-center text-xs sm:text-sm">Đăng nhập</Link><Link to="/register" className="rounded-full border border-border-subtle bg-white px-4 py-3 text-xs font-bold text-text-body transition-colors hover:border-brand-primary hover:text-brand-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-link sm:text-sm">Đăng ký</Link></>}
          </nav>
        </header>
        <main id="main-content" className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-12 pt-10 sm:px-10 sm:pt-16 lg:grid-cols-2 lg:gap-16 lg:px-12 lg:pb-20">
          <div>
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-aqua-splash bg-aqua-mist px-3 py-1.5 text-[11px] font-bold tracking-wide text-deep-teal-hover"><span className="size-1.5 rounded-full bg-deep-teal" />ĐI CÙNG NHAU, XA HƠN MỘT CHÚT.</p>
            <h1 className="max-w-lg text-[40px] font-extrabold leading-[1.2] tracking-[-0.04em] sm:text-5xl lg:text-[56px]">{user ? <>Chào {user.displayName},<br />hôm nay mình <span className="text-brand-primary-dark">đi đâu?</span></> : <>Chuyến đi tuyệt vời<br />bắt đầu từ<br /><span className="text-brand-primary-dark">một kế hoạch chung.</span></>}</h1>
            <p className="mt-6 max-w-md text-[15px] leading-7 text-text-secondary">Cùng chọn điểm đến, sắp xếp lịch trình và lưu giữ những khoảnh khắc. ViGo để mọi người cùng góp một phần vào chuyến đi.</p>
            {user ? <div className="mt-8 max-w-md rounded-xl border border-status-success-border bg-status-success-bg p-4 text-sm leading-6 text-consensus-emerald"><div className="flex items-center gap-2 font-bold"><Check size={18} />Bạn đã đăng nhập thành công</div><p className="mt-1 text-xs">Tài khoản của bạn đã sẵn sàng cho những hành trình mới.</p></div> : <Link to="/register" className="mt-8 inline-flex min-h-14 items-center gap-4 rounded-full bg-soft-coral px-7 text-sm font-extrabold text-ink shadow-sm transition-all hover:bg-soft-coral-hover hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal focus-visible:ring-offset-2">Bắt đầu chuyến đi ngay <ArrowRight size={18} /></Link>}
            {logout.isError && <div className="mt-4 max-w-md"><FormMessage>{getAuthError(logout.error)}</FormMessage></div>}
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-border-subtle pt-6 text-xs text-text-secondary"><span className="flex items-center gap-2"><UsersRound size={16} className="text-brand-primary" />Lên kế hoạch cùng nhau</span><span className="flex items-center gap-2"><Route size={16} className="text-brand-primary" />Mỗi hành trình, một câu chuyện</span></div>
          </div>
          <div className="relative mx-auto w-full max-w-lg pb-6 pr-4 sm:pr-0">
            <img src={journeyIllustration} alt="Minh họa cung đường ven biển, núi xanh và các điểm đến nối nhau" width={1000} height={960} className="aspect-[1.06] w-full rounded-[32px] object-cover" />
            <div className="absolute -bottom-2 left-4 right-0 flex items-center gap-3 rounded-2xl border border-border-subtle bg-white p-4 shadow-lg shadow-slate-900/5 sm:-left-5 sm:right-10 sm:p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-primary-light text-brand-primary-dark"><MapPin size={21} /></span>
              <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-secondary">Một hành trình đang chờ</p><p className="mt-1 text-sm font-bold">Đà Nẵng & Hội An</p><p className="mt-1 text-[11px] text-text-secondary">3 ngày · Những người bạn · Vô vàn kỷ niệm</p></div>
              <span aria-hidden="true" className="hidden size-8 place-items-center rounded-full bg-brand-primary-light/60 text-brand-primary-dark sm:grid"><ArrowRight size={16} /></span>
            </div>
          </div>
        </main>
        <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-[11px] text-text-secondary sm:px-10 lg:px-12"><p>© {new Date().getFullYear()} ViGo. Mọi hành trình đều đáng nhớ.</p><p>Được tạo nên cho những chuyến đi cùng nhau.</p></footer>
      </div>
      <Outlet />
    </>
  );
}
