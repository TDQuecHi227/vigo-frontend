import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCircle2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { ScrollReveal } from './ScrollReveal';
import { marketingCtaLinkClass } from './marketingStyles';

interface HowItWorksSectionProps {
  primaryStartRoute: string;
  primaryStartState?: { returnTo: string };
}

export function HowItWorksSection({
  primaryStartRoute,
  primaryStartState,
}: HowItWorksSectionProps) {
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});
  const markFailed = (key: string) => setFailedImgs((prev) => ({ ...prev, [key]: true }));

  return (
    <section id="cach-hoat-dong" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12 scroll-mt-24">
      <div className="text-center space-y-2.5 max-w-2xl mx-auto">
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-ink-primary leading-[1.2] text-balance">
          Từ ý tưởng đến kỷ niệm chỉ trong 3 bước
        </h2>
        <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
          Bắt đầu từ lịch trình mẫu hoặc tự tạo chuyến mới chỉ trong vài phút.
        </p>
      </div>

      <div className="space-y-12 sm:space-y-16">
        {/* Step 1: Filter & Copy Template */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <ScrollReveal direction="left" className="lg:col-span-6">
          <div className="rounded-[28px] bg-surface/80 border border-border-subtle p-5 sm:p-8">
            <div className="rounded-2xl bg-white border border-border-subtle shadow-sm p-5 space-y-4">
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="px-3 py-1 rounded-full bg-surface text-ink-primary">Đà Nẵng</span>
                <span className="px-3 py-1 rounded-full bg-surface text-ink-primary">3 ngày</span>
                <span className="px-3 py-1 rounded-full bg-surface text-ink-primary">~3.500.000đ/người</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border-subtle p-3 space-y-2">
                  {failedImgs.step1a ? (
                    <div className="w-full h-20 rounded-lg bg-primary-soft" />
                  ) : (
                    <img
                      src="https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=360&auto=format&fit=crop&q=75"
                      alt=""
                      className="w-full h-20 rounded-lg object-cover bg-surface"
                      loading="lazy"
                      onError={() => markFailed('step1a')}
                    />
                  )}
                  <div className="text-xs font-extrabold text-ink-primary">Đà Nẵng &amp; Hội An</div>
                  <div className="text-xs text-ink-secondary">3N2Đ · Biển &amp; phố cổ</div>
                </div>

                <div className="rounded-xl border border-border-subtle p-3 space-y-2">
                  {failedImgs.step1b ? (
                    <div className="w-full h-20 rounded-lg bg-secondary-soft" />
                  ) : (
                    <img
                      src="https://images.unsplash.com/photo-1528127269322-539801943592?w=360&auto=format&fit=crop&q=75"
                      alt=""
                      className="w-full h-20 rounded-lg object-cover bg-surface"
                      loading="lazy"
                      onError={() => markFailed('step1b')}
                    />
                  )}
                  <div className="text-xs font-extrabold text-ink-primary">Vịnh Hạ Long</div>
                  <div className="text-xs text-ink-secondary">3N2Đ · Du thuyền &amp; kayak</div>
                </div>
              </div>
            </div>
          </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delayMs={80} className="lg:col-span-6 space-y-3 text-left lg:pl-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-primary-hover/45 text-primary-active text-xs font-extrabold">
              Bước 1
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight leading-snug text-balance">
              Khởi tạo từ đầu hoặc chọn lịch trình mẫu
            </h3>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-lg text-pretty">
              Nhập điểm đến, thời gian và ngân sách dự kiến để lọc nhanh kho lịch trình mẫu do đội ngũ ViGo chọn lọc.
              Chỉ cần một cú nhấp để sao chép sang chuyến đi riêng của nhóm mà không ảnh hưởng bản gốc.
            </p>
          </ScrollReveal>
        </div>

        {/* Step 2: Invite up to 15 friends, Drag-drop, Vote & Map */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <ScrollReveal direction="left" delayMs={80} className="lg:col-span-6 space-y-3 text-left lg:pr-4 order-2 lg:order-1">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-secondary-hover/45 text-secondary-hover text-xs font-extrabold">
              Bước 2
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight leading-snug text-balance">
              Mời nhóm cùng kéo-thả, bình chọn và xem bản đồ
            </h3>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-lg text-pretty">
              Gửi đường dẫn mời tối đa 15 người tham gia, chọn rõ ai được chỉnh sửa lịch trình và ai chỉ xem. Cả nhóm
              cùng kéo-thả quán ngon vào khung giờ, bỏ phiếu chốt điểm đến và kiểm tra đường đi thuận tiện nhất.
            </p>
          </ScrollReveal>

          <ScrollReveal direction="right" className="lg:col-span-6 order-1 lg:order-2">
          <div className="rounded-[28px] bg-surface/80 border border-border-subtle p-5 sm:p-8 flex flex-col items-center gap-4">
            <div className="w-full rounded-2xl bg-white border border-border-subtle shadow-sm p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                <div>
                  <div className="text-xs font-extrabold text-ink-primary">Chuyến đi Đà Nẵng (6/15 người)</div>
                  <div className="text-xs text-ink-secondary">Mời qua email hoặc đường dẫn</div>
                </div>
                <span className="px-3 py-1 rounded-full border border-border-subtle bg-surface text-ink-secondary text-xs font-bold">
                  Phân quyền nhóm
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { name: 'Minh Anh', role: 'Người tạo chuyến' },
                  { name: 'Hoàng Huy', role: 'Cùng chỉnh sửa' },
                  { name: 'Thanh Tú', role: 'Chỉ xem lịch trình' },
                ].map((member) => (
                  <div key={member.name} className="flex items-center justify-between rounded-xl bg-surface/75 px-3 py-2">
                    <span className="font-bold text-ink-primary">{member.name}</span>
                    <span className="text-xs text-ink-secondary font-medium">{member.role}</span>
                  </div>
                ))}
              </div>
            </div>

            <Link
              to={primaryStartRoute}
              state={primaryStartState}
              className={cn(marketingCtaLinkClass, 'min-h-[44px] px-5 py-2.5 text-xs sm:text-sm')}
            >
              Bắt đầu tạo chuyến đi
            </Link>
          </div>
          </ScrollReveal>
        </div>

        {/* Step 3: VND Split & Activity Album */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <ScrollReveal direction="left" className="lg:col-span-6">
          <div className="rounded-[28px] bg-surface/80 border border-border-subtle p-5 sm:p-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-white border border-border-subtle shadow-sm p-4 space-y-2.5">
                <div className="text-xs font-extrabold text-ink-primary">Tất toán công nợ</div>
                <div className="flex items-center gap-2 text-xs font-bold text-secondary-hover">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Đã cân bằng 0đ</span>
                </div>
                <div className="text-xs text-ink-secondary leading-relaxed">
                  Mọi khoản chi bằng VND đã được xác nhận hai chiều rõ ràng.
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-border-subtle shadow-sm p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-ink-primary">Album Ngày 2</span>
                  <span className="text-xs font-bold text-primary-active">24 ảnh</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {failedImgs.step3a ? (
                    <div className="h-12 w-full rounded-lg bg-primary-soft" />
                  ) : (
                    <img
                      src="https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=180&auto=format&fit=crop&q=70"
                      alt=""
                      className="h-12 w-full rounded-lg object-cover bg-surface"
                      loading="lazy"
                      onError={() => markFailed('step3a')}
                    />
                  )}
                  {failedImgs.step3b ? (
                    <div className="h-12 w-full rounded-lg bg-secondary-soft" />
                  ) : (
                    <img
                      src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=180&auto=format&fit=crop&q=70"
                      alt=""
                      className="h-12 w-full rounded-lg object-cover bg-surface"
                      loading="lazy"
                      onError={() => markFailed('step3b')}
                    />
                  )}
                  <img
                    src="/images/dest-sapa-400.jpg"
                    alt=""
                    className="h-12 w-full rounded-lg object-cover bg-surface"
                    loading="lazy"
                  />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
                  <Check className="w-3.5 h-3.5 text-secondary-hover" aria-hidden="true" />
                  <span>Gom đúng theo từng điểm dừng</span>
                </div>
              </div>
            </div>
          </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delayMs={80} className="lg:col-span-6 space-y-3 text-left lg:pl-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-border-default text-ink-primary text-xs font-extrabold">
              Bước 3
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight leading-snug text-balance">
              Đi chơi thoải mái, chia tiền rõ ràng, giữ trọn ảnh đẹp
            </h3>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-lg text-pretty">
              Trong và sau chuyến đi, mọi khoản chi chung đều được ghi lại bằng VND và tự động tối ưu cách trả lại. Ảnh
              chụp của từng người được gom về đúng hoạt động để ai cũng dễ dàng xem và tải về.
            </p>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
