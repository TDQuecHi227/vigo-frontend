import { useState } from 'react';
import { useTrips, useDeleteTrip } from '@/features/trip/hooks/useTrips';
import { TripCard } from '@/features/trip/components/TripCard';
import { Button } from '@/components/ui/Button';
import { Compass, Plus } from 'lucide-react';

export interface RecentTripsFeedProps {
  onOpenCreateModal: () => void;
}

export function RecentTripsFeed({ onOpenCreateModal }: RecentTripsFeedProps) {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed'>('all');
  const [nowTs] = useState(() => Date.now());
  const { data, isLoading, isError } = useTrips();
  const { mutate: deleteTrip } = useDeleteTrip();

  const allTrips = data?.content || [];
  const upcomingCount = allTrips.filter((t) => new Date(t.endDate).getTime() >= nowTs).length;
  const completedCount = allTrips.filter((t) => new Date(t.endDate).getTime() < nowTs).length;

  const filteredTrips = allTrips.filter((t) => {
    const end = new Date(t.endDate).getTime();
    if (filter === 'upcoming') return end >= nowTs;
    if (filter === 'completed') return end < nowTs;
    return true;
  });

  return (
    <div className="space-y-6 text-left">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Compass className="h-6 w-6 text-[#FF6500]" />
            Chuyến Đi Của Bạn
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Quản lý các chuyến đi nhóm đang chuẩn bị hoặc đã đồng hành cùng nhau.
          </p>
        </div>

        {/* Filter controls & Create button */}
        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({allTrips.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('upcoming')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                filter === 'upcoming'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sắp tới ({upcomingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('completed')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                filter === 'completed'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đã hoàn thành ({completedCount})
            </button>
          </div>

          <Button
            variant="cta"
            size="sm"
            onClick={onOpenCreateModal}
            leftIcon={<Plus className="h-4 w-4" />}
            className="text-xs px-3.5 py-2 font-bold"
          >
            Tạo chuyến đi
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 py-8">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-96 rounded-[20px] bg-slate-100 animate-pulse border border-slate-200"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6 text-center text-rose-700">
          <p className="text-sm font-semibold">Không thể tải danh sách chuyến đi.</p>
          <p className="text-xs text-rose-500 mt-1">Vui lòng thử lại sau.</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && filteredTrips.length === 0 && (
        <div className="rounded-[24px] border-2 border-dashed border-slate-200 bg-white p-12 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-[#FF6500]">
            <Compass className="h-8 w-8 text-[#FF6500]" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-base font-bold text-slate-900">
              Chưa có chuyến đi nào ở mục này
            </h3>
            <p className="text-xs text-slate-500">
              Hãy tạo một chuyến đi mới ngay hôm nay và gửi lời mời đến bạn bè để cùng lên lịch trình!
            </p>
          </div>
          <Button
            variant="cta"
            onClick={onOpenCreateModal}
            leftIcon={<Plus className="h-4 w-4" />}
            className="mx-auto"
          >
            Tạo Chuyến Đi Đầu Tiên
          </Button>
        </div>
      )}

      {/* Trips Grid */}
      {!isLoading && !isError && filteredTrips.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTrips.map((trip) => (
            <TripCard
              key={trip.id}
              trip={trip}
              onDelete={(id) => deleteTrip(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
