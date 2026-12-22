import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { parseISO, startOfDay } from 'date-fns';
import { ArrowRight, ArrowUpRight, Clock, MapPin } from 'lucide-react';
import { itineraryApi } from '@/features/trip-planner/api/itineraryApi';
import { RecommendedTemplates } from '@/features/templates/components/RecommendedTemplates';
import type { TripResponse } from '@/features/trip/types/trip.types';
import { formatDate } from '@/utils/formatters';

export interface ActiveTripItineraryPreviewProps {
  trip: TripResponse | null;
}

export function ActiveTripItineraryPreview({ trip }: ActiveTripItineraryPreviewProps) {
  const tripId = trip?.id ?? '';
  const [todayStartTs] = useState(() => startOfDay(new Date()).getTime());

  const itineraryQuery = useQuery({
    queryKey: ['trips', 'detail', tripId, 'itinerary-preview'],
    queryFn: () => itineraryApi.getItinerary(tripId),
    enabled: Boolean(tripId),
    staleTime: 30_000,
  });

  if (!trip) {
    return (
      <RecommendedTemplates
        layout="list"
        subtitle="Gợi ý lịch trình giúp bạn bắt đầu chuyến đi đầu tiên"
      />
    );
  }

  const allDays = itineraryQuery.data?.days ?? [];
  const hasAnyItems = allDays.some((day) => (day.items?.length ?? 0) > 0);

  const upcomingItems = allDays
    .filter((day) => {
      if (!day.date) return true;
      try {
        return startOfDay(parseISO(day.date)).getTime() >= todayStartTs;
      } catch {
        return true;
      }
    })
    .flatMap((day) =>
      (day.items ?? []).map((item) => ({
        dayNumber: day.dayNumber,
        dayDate: day.date,
        item,
      }))
    )
    .slice(0, 3);

  return (
    <section
      aria-label={`Lịch trình ${trip.name}`}
      className="space-y-3 text-left"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-ink-primary truncate">
            Lịch trình {trip.name}
          </h2>
          <p className="mt-0.5 text-sm text-ink-secondary truncate">
            Các hoạt động đã lên kế hoạch tại {trip.destination || 'điểm đến'}
          </p>
        </div>

        <Link
          to={`/trips/${trip.id}`}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-primary-soft px-3.5 py-1.5 text-xs sm:text-sm font-bold text-primary hover:bg-primary-hover hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span>Mở lịch trình</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      {itineraryQuery.isPending ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-20 rounded-2xl border border-border-subtle bg-card p-3.5 animate-pulse"
            />
          ))}
        </div>
      ) : itineraryQuery.isError ? (
        <div className="rounded-2xl border border-error/30 bg-error-bg px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm font-semibold text-error">
            Không thể tải lịch trình chuyến đi.
          </p>
          <button
            type="button"
            onClick={() => void itineraryQuery.refetch()}
            className="inline-flex min-h-9 items-center justify-center rounded-full border border-border-default bg-card px-4 text-xs font-bold text-ink-primary hover:bg-surface cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      ) : upcomingItems.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-card px-5 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div>
            <p className="text-sm font-bold text-ink-primary">
              {hasAnyItems
                ? 'Không còn hoạt động nào từ hôm nay trở đi'
                : 'Chuyến đi này chưa có hoạt động nào'}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {hasAnyItems
                ? 'Các hoạt động trước đó đã kết thúc. Mở lịch trình để xem toàn bộ chuyến đi.'
                : 'Thêm địa điểm tham quan, ăn uống để cả nhóm cùng bình chọn và sắp xếp theo ngày.'}
            </p>
          </div>
          <Link
            to={`/trips/${trip.id}`}
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-primary hover:bg-primary-hover active:bg-primary-active px-4 text-xs font-bold text-white transition-colors"
          >
            <span>{hasAnyItems ? 'Xem lịch trình' : 'Thêm hoạt động'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {upcomingItems.map(({ dayNumber, dayDate, item }) => {
            const timeRange =
              item.startTime && item.endTime
                ? `${item.startTime} – ${item.endTime}`
                : item.startTime || 'Linh hoạt';
            const dateText = formatDate(dayDate);

            return (
              <Link
                key={item.id}
                to={`/trips/${trip.id}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-card p-3.5 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="min-w-14 shrink-0 rounded-xl bg-secondary-soft px-2.5 py-2 text-center leading-tight">
                    <span className="block text-[11px] font-bold text-secondary-hover">
                      Ngày {dayNumber}
                    </span>
                    {dateText && (
                      <span className="mt-0.5 block text-[10px] font-medium text-ink-secondary tabular-nums">
                        {dateText.slice(0, 5)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm sm:text-base font-bold text-ink-primary group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-ink-secondary" aria-hidden="true" />
                        <span>{timeRange}</span>
                      </span>
                      {(item.placeName || item.note) && (
                        <span className="inline-flex min-w-0 items-center gap-1 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
                          <span className="truncate">{item.placeName || item.note}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-ink-secondary group-hover:bg-primary-soft group-hover:text-primary transition-colors"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
