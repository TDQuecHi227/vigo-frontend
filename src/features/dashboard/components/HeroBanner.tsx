import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { Sparkles, Plus, Compass } from 'lucide-react';

export interface HeroBannerProps {
  onOpenCreateModal: () => void;
  totalTripsCount?: number;
}

export function HeroBanner({ onOpenCreateModal, totalTripsCount = 3 }: HeroBannerProps) {
  const user = useAuthStore((state) => state.user);
  const displayName = user?.displayName || 'Nhà Khám Phá';

  return (
    <div
      className="relative overflow-hidden rounded-[28px] bg-white text-slate-900 p-7 sm:p-10 shadow-lg border border-slate-200/80 bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('/images/home-hero-bg.png')",
      }}
    >
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left text column */}
        <div className="lg:col-span-8 space-y-4 text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-900 text-xs font-bold tracking-wide shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#FF6500]" />
            Nền tảng lập kế hoạch du lịch cộng tác
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Xin chào, {displayName}! 👋
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed font-medium">
            Mỗi hành trình tuyệt vời đều bắt đầu từ một ý tưởng chung. Hãy cùng nhóm bạn bình chọn mốc giờ, chia sẻ địa điểm và quản lý chi phí dễ dàng ngay trên ViGo.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Button
              variant="cta"
              onClick={onOpenCreateModal}
              leftIcon={<Plus className="h-5 w-5" />}
              className="text-base px-6 shadow-md shadow-orange-500/25 text-white"
            >
              Tạo Chuyến Đi Mới
            </Button>
          </div>
        </div>

        {/* Right mini stats card */}
        <div className="lg:col-span-4 bg-white/70 backdrop-blur-md rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-700 font-semibold">
            <span className="flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-[#FF6500]" />
              Tổng quan hoạt động
            </span>
            <span className="text-[#FF6500] font-bold">ViGo Active</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="bg-white/90 rounded-xl p-3 border border-slate-200/70 shadow-xs text-left">
              <div className="text-2xl font-black text-slate-900">{totalTripsCount}</div>
              <div className="text-xs text-slate-500 mt-0.5 font-medium">Chuyến đi của bạn</div>
            </div>

            <div className="bg-white/90 rounded-xl p-3 border border-slate-200/70 shadow-xs text-left">
              <div className="text-2xl font-black text-[#FF6500]">100%</div>
              <div className="text-xs text-slate-500 mt-0.5 font-medium">Đồng thuận nhóm</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
