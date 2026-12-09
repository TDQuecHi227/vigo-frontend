import { useState } from 'react';
import { GripVertical, Image as ImageIcon } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

const ALBUM_THUMBS = [
  'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=200&auto=format&fit=crop&q=70',
  'https://images.unsplash.com/photo-1528127269322-539801943592?w=200&auto=format&fit=crop&q=70',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=200&auto=format&fit=crop&q=70',
  '/images/dest-sapa-400.jpg',
] as const;

export function CollaborationBentoSection() {
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  return (
    <section id="tinh-nang" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8 scroll-mt-24">
      <div className="text-center space-y-2.5 max-w-2xl mx-auto">
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-ink-primary leading-[1.2] text-balance">
          Mọi công cụ cần thiết cho chuyến đi nhóm
        </h2>
        <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
          Lên lịch, xem bản đồ, chia tiền và lưu ảnh chung trên cùng một không gian.
        </p>
      </div>

      {/* 2x2 Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card 1 (Top-Left White): Drag-drop Itinerary & Live Poll */}
        <ScrollReveal delayMs={0} className="lg:col-span-6 flex">
          <div className="w-full rounded-[28px] border border-border-subtle bg-surface/75 shadow-[inset_0_5px_0_0_var(--color-secondary-hover)] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <h3 className="text-xl font-extrabold text-ink-primary text-balance">
              Lịch trình kéo-thả &amp; Bình chọn trực tiếp
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed text-pretty">
              Sắp xếp hoạt động theo từng ngày bằng thao tác kéo-thả. Khi thêm một địa điểm mới vào khung giờ, cả nhóm
              có thể bỏ phiếu và bình luận ngay tại chỗ.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-border-subtle p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-ink-primary">Ngày 1 • Đà Lạt</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-secondary-hover/45 text-secondary-hover font-bold">
                Cập nhật tức thì
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-xl bg-surface/80 px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <GripVertical className="w-3.5 h-3.5 text-ink-secondary shrink-0" aria-hidden="true" />
                  <span className="font-bold text-ink-primary truncate">08:30 · Cà phê Túi Mơ To</span>
                </div>
                <span className="text-xs font-semibold text-secondary-hover shrink-0">Đã chốt</span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border-default bg-surface px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <GripVertical className="w-3.5 h-3.5 text-ink-secondary shrink-0" aria-hidden="true" />
                  <span className="font-bold text-ink-primary truncate">18:30 · Lẩu gà lá é Tao Ngộ</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-primary-hover/45 text-primary-active text-[11px] font-bold shrink-0">
                  Đang bình chọn (4/6)
                </span>
              </div>
            </div>
          </div>
          </div>
        </ScrollReveal>

        {/* Card 2 (Top-Right): Interactive Route Map with Curved Top Coral Accent */}
        <ScrollReveal delayMs={60} className="lg:col-span-6 flex">
          <div className="w-full rounded-[28px] border border-border-subtle bg-surface/75 shadow-[inset_0_5px_0_0_var(--color-primary-hover)] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-2 pt-1">
            <h3 className="text-xl font-extrabold text-ink-primary leading-snug text-balance">
              Bản đồ tương tác &amp; Lộ trình di chuyển
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed text-pretty">
              Tìm kiếm địa điểm, gợi ý địa chỉ và quan sát toàn bộ điểm đến ngay trên bản đồ. Tự động vẽ tuyến đường
              thực tế theo khoảng cách đi bộ, xe máy hoặc ô tô.
            </p>
          </div>

          <div className="rounded-2xl bg-card border border-border-subtle text-ink-primary p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-extrabold">Tuyến đường Ngày 1</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-primary-hover/45 text-primary-active font-bold">
                4,2 km · 14 phút (Xe máy)
              </span>
            </div>

            <svg
              aria-hidden="true"
              className="w-full h-24 rounded-xl bg-surface border border-border-subtle"
              viewBox="0 0 360 96"
              fill="none"
            >
              <path
                d="M 48 64 C 110 22, 165 74, 212 42 C 254 18, 286 52, 316 36"
                stroke="#D9363E"
                strokeWidth="2.5"
                strokeDasharray="5 5"
                strokeLinecap="round"
              />
              <circle cx="48" cy="64" r="10" fill="#D9363E" />
              <text x="48" y="68" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                A
              </text>
              <circle cx="212" cy="42" r="10" fill="#007A70" />
              <text x="212" y="46" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                B
              </text>
              <circle cx="316" cy="36" r="10" fill="#D9363E" />
              <text x="316" y="40" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                C
              </text>
            </svg>
          </div>
          </div>
        </ScrollReveal>

        {/* Card 3 (Bottom-Left White): Expense Split & Clear Settlement */}
        <ScrollReveal delayMs={120} className="lg:col-span-6 flex">
          <div className="w-full rounded-[28px] border border-border-subtle bg-surface/75 shadow-[inset_0_5px_0_0_var(--color-primary-hover)] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <h3 className="text-xl font-extrabold text-ink-primary text-balance">
              Chia tiền nhóm &amp; Xác nhận trả nợ rõ ràng
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed text-pretty">
              Ghi nhận chi phí bằng VND, chia đều hoặc theo tỷ lệ tùy chỉnh. Hệ thống tự tính số dư và gợi ý cách
              chuyển khoản ít giao dịch nhất cho cả nhóm.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-border-subtle p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between text-xs border-b border-border-subtle pb-2.5">
              <span className="text-ink-secondary font-medium">Tổng chi chuyến đi</span>
              <span className="text-sm font-extrabold text-ink-primary tabular-nums">8.400.000đ</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-ink-primary">Huy → Vũ</span>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-sm font-extrabold text-ink-primary tabular-nums">450.000đ</span>
                  <span className="font-semibold text-secondary-hover">Đã trả</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-ink-primary">Lan → Vũ</span>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-sm font-extrabold text-ink-primary tabular-nums">320.000đ</span>
                  <span className="font-medium text-ink-secondary">Chờ xác nhận</span>
                </div>
              </div>
            </div>
          </div>
          </div>
        </ScrollReveal>

        {/* Card 4 (Bottom-Right White): Activity-Linked Photo Album */}
        <ScrollReveal delayMs={180} className="lg:col-span-6 flex">
          <div className="w-full rounded-[28px] border border-border-subtle bg-surface/75 shadow-[inset_0_5px_0_0_var(--color-secondary-hover)] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <h3 className="text-xl font-extrabold text-ink-primary text-balance">
              Album ảnh gắn theo từng hoạt động
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed text-pretty">
              Không còn cảnh lội hàng trăm tin nhắn tìm ảnh. Tải ảnh lên bất cứ lúc nào kể cả sau chuyến đi, ảnh tự xếp
              vào đúng địa điểm để cả nhóm xem và tải về.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-border-subtle p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-ink-primary">Check-in Đồi Chè Cầu Đất</div>
                <div className="text-xs text-ink-secondary">07:30 · 12 ảnh</div>
              </div>
              <span className="px-2.5 py-1 rounded-full border border-border-subtle bg-surface text-ink-secondary text-xs font-semibold">
                Lưu theo điểm dừng
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {ALBUM_THUMBS.map((src, idx) => (
                <div key={src} className="relative h-14 rounded-xl overflow-hidden bg-surface">
                  {failedThumbs[src] ? (
                    <div className="w-full h-full bg-secondary-soft" />
                  ) : (
                    <img
                      src={src}
                      alt=""
                      className="w-full h-full object-cover"
                      loading="lazy"
                      onError={() => setFailedThumbs((prev) => ({ ...prev, [src]: true }))}
                    />
                  )}
                  {idx === 3 && (
                    <span className="absolute inset-0 bg-ink-primary/65 text-white text-xs font-bold flex items-center justify-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      +9
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
