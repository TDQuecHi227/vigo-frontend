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
    <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-black via-slate-900 to-black text-white p-7 sm:p-10 shadow-xl border border-slate-800">
      {/* Background ambient lighting */}
      <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl pointer-events-none" />
      <div className="absolute right-40 -bottom-20 h-64 w-64 rounded-full bg-orange-600/15 blur-3xl pointer-events-none" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left text column */}
        <div className="lg:col-span-8 space-y-4 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30 text-xs font-semibold tracking-wide">
            <Sparkles className="h-3.5 w-3.5 text-orange-400" />
            Nền tảng lập kế hoạch du lịch cộng tác
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
            Xin chào, {displayName}! 👋
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
            Mỗi hành trình tuyệt vời đều bắt đầu từ một ý tưởng chung. Hãy cùng nhóm bạn bình chọn mốc giờ, chia sẻ địa điểm và quản lý chi phí dễ dàng ngay trên ViGo.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Button
              variant="cta"
              onClick={onOpenCreateModal}
              leftIcon={<Plus className="h-5 w-5" />}
              className="text-base px-6 shadow-lg shadow-orange-950/40"
            >
              Tạo Chuyến Đi Mới
            </Button>
          </div>
        </div>

        {/* Right mini stats card */}
        <div className="lg:col-span-4 bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-300 font-medium">
            <span className="flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-orange-400" />
              Tổng quan hoạt động
            </span>
            <span className="text-orange-400 font-bold">ViGo Active</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="bg-black/60 rounded-xl p-3 border border-white/10 text-left">
              <div className="text-2xl font-black text-white">{totalTripsCount}</div>
              <div className="text-xs text-slate-400 mt-0.5">Chuyến đi của bạn</div>
            </div>

            <div className="bg-black/60 rounded-xl p-3 border border-white/10 text-left">
              <div className="text-2xl font-black text-orange-400">100%</div>
              <div className="text-xs text-slate-400 mt-0.5">Đồng thuận nhóm</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

