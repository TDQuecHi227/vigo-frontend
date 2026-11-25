import { MapPin, Globe, Award } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useTrips } from '@/features/trip/hooks/useTrips';

export function WorldPassportMap() {
  const { data } = useTrips();
  const trips = data?.content || [];

  return (
    <div className="rounded-[24px] bg-white border border-[#E2E8F0] p-6 shadow-xs text-left space-y-5">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-[#FF6500]" />
            <h2 className="text-lg font-bold text-slate-900">
              Hộ Chiếu Khám Phá ViGo
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Dấu ấn các điểm đến thực tế từ danh sách chuyến đi của bạn trên hệ thống.
          </p>
        </div>

        <Badge variant="orange" icon={<Award className="h-3.5 w-3.5" />}>
          {trips.length} Điểm đến
        </Badge>
      </div>

      {/* Destination Stamp Grid from Real User Trips */}
      {trips.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
          {trips.slice(0, 3).map((trip) => {
            const year = trip.startDate
              ? new Date(trip.startDate).getFullYear().toString()
              : '2026';
            return (
              <div
                key={trip.id}
                className="group relative rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-4 hover:border-orange-400 hover:bg-orange-50/30 transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-xs text-orange-600">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {year}
                  </span>
                </div>

                <div className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors truncate">
                  {trip.destination}
                </div>
                <div className="text-xs text-slate-500 truncate mt-0.5">
                  {trip.name}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center text-xs text-slate-400 space-y-1">
          <p className="font-semibold text-slate-600">Chưa có dấu ấn hộ chiếu nào.</p>
          <p>Tạo chuyến đi đầu tiên để đóng dấu hành trình của bạn vào hộ chiếu ViGo!</p>
        </div>
      )}
    </div>
  );
}
