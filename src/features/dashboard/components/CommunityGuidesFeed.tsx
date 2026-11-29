import { useQuery } from '@tanstack/react-query';
import { placeApi } from '@/features/place/api/placeApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Sparkles, MapPin, ArrowRight, Compass } from 'lucide-react';
import { toast } from 'sonner';

export function CommunityGuidesFeed() {
  const { data: destinations = [], isLoading, isError } = useQuery({
    queryKey: ['destinations', 'Vietnam'],
    queryFn: () => placeApi.getDestinations('Vietnam'),
    staleTime: 1000 * 60 * 5,
  });

  const handleSelectDestination = (name: string) => {
    toast.success(`Đã chọn điểm đến ${name}!`, {
      description: 'Bạn có thể tạo chuyến đi mới với điểm đến này.',
    });
  };

  return (
    <div className="space-y-6 text-left">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-[#FF6500]" />
            Điểm Đến Nổi Bật Được Đề Xuất
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Dữ liệu địa danh được đồng bộ trực tiếp từ hệ thống API định vị ViGo.
          </p>
        </div>

        <Badge variant="orange">Khám phá thời gian thực</Badge>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 rounded-[20px] bg-slate-100 animate-pulse border border-slate-200"
            />
          ))}
        </div>
      )}

      {/* Error or Empty State */}
      {isError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6 text-center text-rose-700">
          <p className="text-sm font-semibold">Chưa thể tải danh sách điểm đến từ máy chủ.</p>
        </div>
      )}

      {/* Guides/Destinations Grid */}
      {!isLoading && !isError && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {destinations.slice(0, 6).map((dest, idx) => (
            <div
              key={dest.externalPlaceId || `${dest.name}-${idx}`}
              className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] bg-white border border-[#E2E8F0] shadow-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1 p-5 space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-xl bg-orange-50 text-[#FF6500] font-bold text-sm flex items-center justify-center">
                    <Compass className="h-4 w-4" />
                  </span>
                  <Badge variant="orange" size="sm">Điểm đến</Badge>
                </div>

                <h3 className="text-base font-bold text-slate-900 group-hover:text-[#FF6500] transition-colors leading-snug">
                  {dest.name}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-2">
                  {dest.address}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-orange-500" />
                  <span>
                    {dest.latitude?.toFixed(2)}, {dest.longitude?.toFixed(2)}
                  </span>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleSelectDestination(dest.name)}
                  className="text-xs font-semibold rounded-full"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Khám Phá
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
