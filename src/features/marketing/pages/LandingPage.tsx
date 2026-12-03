import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { cn } from '@/utils/cn';
import {
  beforeAfterComparisons,
  groupWorkflowSteps,
  sampleDestinations,
  type DestinationSample,
} from '../data/landingMockData';
import { PlannerPreviewShowcase } from '../components/PlannerPreviewShowcase';
import { DestinationPreviewModal } from '../components/DestinationPreviewModal';
import { LandingAmbientBackdrop } from '../components/LandingAmbientBackdrop';
import { marketingCtaLinkClass, marketingSecondaryLinkClass } from '../components/marketingStyles';

export default function LandingPage() {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();
  const primaryStartRoute = isAuthenticated ? '/home' : '/register';
  const primaryStartState = isAuthenticated ? undefined : { returnTo: '/' };
  const primaryStartLabel = isAuthenticated ? 'Vào bảng điều khiển' : 'Bắt đầu lên lịch';

  const [selectedDestination, setSelectedDestination] = useState<DestinationSample | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const activeDestination = location.pathname === '/' ? selectedDestination : null;

  return (
    <div className="relative isolate overflow-x-clip space-y-20 pb-20 text-slate-900">
      <LandingAmbientBackdrop />
      {/* 1. Hero + Interactive Preview Band with subtle Aqua Splash wash */}
      <div className="bg-gradient-to-b from-[#85CED1]/15 via-[#F0F9FA]/45 to-transparent pt-8 sm:pt-12 pb-6 space-y-10 sm:space-y-12">
        <section className="relative text-center space-y-5 max-w-4xl mx-auto px-4">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.18] text-balance">
            Lưu giữ và sắp xếp mọi chuyến đi <span className="text-marketing-accent">cùng hội bạn</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto leading-relaxed text-pretty">
            Từ lúc rủ rê chọn điểm đến, bỏ phiếu quán ngon đến khi chia đều tiền ăn uống — cả nhóm cùng làm chung trên một
            trang duy nhất.
          </p>

          <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              to={primaryStartRoute}
              state={primaryStartState}
              className={cn(marketingCtaLinkClass, 'w-full sm:w-auto min-h-14 py-3 px-8 text-base')}
            >
              {primaryStartLabel}
            </Link>

            <Link
              to="/#xem-truoc"
              onClick={() => {
                if (location.hash === '#xem-truoc') {
                  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  document.getElementById('xem-truoc')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
                }
              }}
              className={cn(marketingSecondaryLinkClass, 'rounded-full w-full sm:w-auto min-h-14 py-3 px-6 text-base')}
            >
              Thử lịch mẫu bên dưới
            </Link>
          </div>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-slate-600">
            <span>Tạo lịch không giới hạn</span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">•</span>
            <span>Chia tiền sòng phẳng</span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">•</span>
            <span>Cả nhóm cùng sửa được</span>
          </div>
        </section>

        {/* 2. Interactive Preview */}
        <PlannerPreviewShowcase />
      </div>

      {/* 3. Before & After + 3-Step Group Workflow */}
      <section id="tinh-nang" className="max-w-5xl mx-auto px-4 space-y-10 scroll-mt-24">
        <div className="text-center space-y-3">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-[1.2] text-balance">
            Thay đổi nhỏ giúp chuyến đi nhẹ nhàng hơn
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed text-pretty">
            Bớt cảnh lội lại tin nhắn cũ hay chỉnh sửa file bảng tính lắt nhắt, để thời gian tận hưởng chuyến đi cùng nhau.
          </p>
        </div>

        <div id="so-sanh" className="overflow-hidden rounded-[24px] border border-slate-200 bg-white divide-y divide-slate-200 text-left scroll-mt-24">
          <div className="hidden md:grid md:grid-cols-12 bg-slate-50 px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <div className="md:col-span-3">Công việc</div>
            <div className="md:col-span-4">Chat nhóm &amp; Excel</div>
            <div className="md:col-span-5 text-marketing-accent">Trên ViGo</div>
          </div>

          {beforeAfterComparisons.map((row) => (
            <div key={row.topic} className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-5 sm:px-6 pt-4 pb-2 md:py-5 items-start">
              <h3 className="md:col-span-3 text-base font-extrabold text-slate-900 leading-snug">{row.topic}</h3>
              <p className="md:col-span-4 text-sm leading-relaxed text-slate-600 text-pretty">
                <span className="font-bold text-slate-700 md:sr-only">Chat nhóm &amp; Excel: </span>
                {row.before}
              </p>
              <p className="md:col-span-5 text-sm leading-relaxed text-slate-900 font-medium text-pretty bg-marketing-surface/65 -mx-5 px-5 py-2.5 sm:-mx-6 sm:px-6 md:mx-0 md:p-0 md:bg-transparent">
                <span className="font-bold text-marketing-accent md:sr-only">Trên ViGo: </span>
                {row.after}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-[28px] bg-marketing-surface border border-marketing-border p-6 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-left">
          {groupWorkflowSteps.map((item, idx) => (
            <div
              key={item.step}
              className={
                idx === 1
                  ? 'border-y md:border-y-0 md:border-x border-marketing-border py-5 md:py-0 md:px-6 space-y-1.5'
                  : 'space-y-1.5'
              }
            >
              <div className="text-xs font-bold uppercase tracking-wider text-marketing-accent">{item.step}</div>
              <h3 className="text-base font-extrabold text-slate-900 leading-snug text-balance">{item.title}</h3>
              <p className="text-sm text-slate-700 leading-relaxed text-pretty">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Sample Destinations */}
      <section id="diem-den" className="max-w-5xl mx-auto px-4 space-y-8 scroll-mt-24">
        <div className="text-left space-y-2">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-[1.2] text-balance">
            Những cung đường gợi ý cho nhóm bạn
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed text-pretty">
            Ngoài lịch trình Đà Lạt ở trên, ngó qua vài cung đường gợi ý khác để lấy cảm hứng trước khi tự xếp chuyến đi cho hội mình.
          </p>
        </div>

        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6 sm:overflow-visible">
          {sampleDestinations.map((dest) => {
            const smallImage =
              dest.imageSmall ?? (dest.image.includes('w=800') ? dest.image.replace('w=800', 'w=400') : undefined);
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => setSelectedDestination(dest)}
                aria-label={`Xem lịch trình mẫu ${dest.name} (${dest.tagline})`}
                className="group relative w-[74vw] max-w-[260px] shrink-0 snap-start sm:w-auto sm:max-w-none h-64 overflow-hidden rounded-[20px] bg-slate-100 shadow-xs hover:shadow-lg transition-all duration-300 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent focus-visible:ring-offset-2"
              >
                {failedImages[dest.id] ? (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#2B7A7E] to-[#1F5E62]" />
                ) : (
                  <img
                    src={dest.image}
                    srcSet={smallImage ? `${smallImage} 400w, ${dest.image} 800w` : undefined}
                    sizes={smallImage ? '(max-width: 639px) 260px, (max-width: 1023px) 45vw, 240px' : undefined}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    loading="lazy"
                    onError={() => setFailedImages((prev) => ({ ...prev, [dest.id]: true }))}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white space-y-0.5">
                  <div className="text-base font-bold leading-snug truncate">{dest.name}</div>
                  <div className="text-xs text-slate-200 leading-snug line-clamp-2">{dest.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 6. Bottom CTA */}
      <section className="max-w-3xl mx-auto px-4">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#F0F9FA] via-white to-[#85CED1]/30 text-slate-900 p-8 sm:p-12 text-center space-y-6 shadow-xl border border-marketing-border">
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-[1.2] text-slate-900 text-balance">
              Cùng bạn bè tạo nên chuyến đi đáng nhớ
            </h2>
            <p className="text-sm sm:text-base text-slate-700 max-w-lg mx-auto leading-relaxed text-pretty">
              {isAuthenticated
                ? 'Mở bảng điều khiển để tiếp tục lịch trình cùng hội bạn.'
                : 'Tạo chuyến đi đầu tiên trong vài phút, miễn phí cho cả nhóm.'}
            </p>
          </div>

          <Link
            to={primaryStartRoute}
            state={primaryStartState}
            className={cn(marketingCtaLinkClass, 'w-full sm:w-auto min-h-14 py-3 px-8 text-base')}
          >
            {primaryStartLabel}
          </Link>
        </div>
      </section>

      {activeDestination && (
        <DestinationPreviewModal
          destination={activeDestination}
          allDestinations={sampleDestinations}
          onSelectDestination={setSelectedDestination}
          onClose={() => setSelectedDestination(null)}
          isAuthenticated={isAuthenticated}
        />
      )}
    </div>
  );
}
