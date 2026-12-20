import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { differenceInCalendarDays, endOfDay, format, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';
import { Calendar, History, MapPin, Search, X } from 'lucide-react';
import { useTrips, useTripMembers } from '@/features/trip/hooks/useTrips';
import type { TripResponse } from '@/features/trip/types/trip.types';
import { AvatarGroup } from '@/components/ui/AvatarGroup';
import { Button } from '@/components/ui/Button';
import { formatDate, formatVND } from '@/utils/formatters';
import { useDashboardShell } from '@/layouts/dashboardShellContext';

const DEFAULT_TRIP_COVER =
  'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&auto=format&fit=crop&q=80';
const LOCAL_FALLBACK_COVER = '/images/dest-sapa-800.jpg';

function getTripDateBadges(startStr: string, endStr: string) {
  try {
    const start = parseISO(startStr);
    const dayNum = format(start, 'dd', { locale: vi });
    const monthLabel = `Th${format(start, 'M', { locale: vi })}`;
    const end = endStr ? parseISO(endStr) : start;
    const totalDays = Math.max(1, differenceInCalendarDays(end, start) + 1);
    return { dayNum, monthLabel, totalDays };
  } catch {
    return { dayNum: '--', monthLabel: 'Ngày', totalDays: 1 };
  }
}

function CompletedTripCard({ trip }: { trip: TripResponse }) {
  const [coverSrc, setCoverSrc] = useState(trip.coverUrl || DEFAULT_TRIP_COVER);
  const { data: membersData } = useTripMembers(trip.id);

  const { dayNum, monthLabel, totalDays } = getTripDateBadges(trip.startDate, trip.endDate);
  const members = membersData ?? trip.members ?? [];
  const avatarUsers = members.map((m) => ({
    id: m.userId,
    name: m.displayName || m.email || 'Thành viên',
    src: m.avatarUrl,
  }));

  const dateRangeText = useMemo(() => {
    const startText = formatDate(trip.startDate);
    const endText = formatDate(trip.endDate);
    if (startText && endText && startText !== endText) {
      return `${startText} – ${endText}`;
    }
    return startText || endText || '';
  }, [trip.startDate, trip.endDate]);

  return (
    <article className="group relative flex flex-col gap-3.5 rounded-2xl border border-border-subtle bg-card p-4 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-secondary-soft border border-border-subtle">
          <img
            src={coverSrc}
            alt=""
            onError={() => {
              if (coverSrc !== LOCAL_FALLBACK_COVER) {
                setCoverSrc(LOCAL_FALLBACK_COVER);
              }
            }}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex items-start gap-1.5">
          <div className="min-w-[46px] rounded-xl px-2 py-1.5 text-center leading-tight bg-surface text-ink-primary border border-border-subtle">
            <strong className="block text-sm font-bold tabular-nums">{dayNum}</strong>
            <span className="text-[11px] font-semibold opacity-90">{monthLabel}</span>
          </div>

          <div className="min-w-[46px] rounded-xl px-2 py-1.5 text-center leading-tight bg-surface text-ink-primary border border-border-subtle">
            <strong className="block text-sm font-bold tabular-nums">{totalDays}</strong>
            <span className="text-[11px] font-semibold opacity-90">Ngày</span>
          </div>
        </div>
      </div>

      <div className="min-w-0 text-left">
        <h3 className="text-base font-bold leading-snug text-ink-primary line-clamp-1">
          <Link
            to={`/trips/${trip.id}`}
            className="rounded after:absolute after:inset-0 after:z-10 group-hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {trip.name}
          </Link>
        </h3>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium text-ink-secondary">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
          <span className="truncate">{trip.destination || 'Chưa rõ điểm đến'}</span>
        </p>
        {dateRangeText && (
          <p className="mt-1 flex items-center gap-1.5 truncate text-[11px] text-ink-muted">
            <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{dateRangeText}</span>
          </p>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
        <div className="text-xs text-ink-secondary truncate">
          Ngân sách:{' '}
          <strong className="font-bold text-ink-primary tabular-nums">
            {formatVND(trip.estimatedBudget)}
          </strong>
        </div>

        {avatarUsers.length > 0 && (
          <AvatarGroup users={avatarUsers} max={2} size="sm" className="shrink-0" />
        )}
      </div>
    </article>
  );
}

export default function TripHistoryPage() {
  const shell = useDashboardShell();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDestination, setSelectedDestination] = useState<string | null>(null);
  const [nowTs] = useState(() => Date.now());

  const { data, isLoading, isError, refetch } = useTrips(0, 50, 'endDate,desc');

  const completedTrips = useMemo(() => {
    const rawTrips = data?.content || [];
    return rawTrips
      .filter((trip) => {
        const refDate = trip.endDate || trip.startDate;
        if (!refDate) return false;
        try {
          return endOfDay(parseISO(refDate)).getTime() < nowTs;
        } catch {
          return false;
        }
      })
      .sort((a, b) => {
        const aTime = new Date(a.endDate || a.startDate).getTime();
        const bTime = new Date(b.endDate || b.startDate).getTime();
        return bTime - aTime;
      });
  }, [data?.content, nowTs]);

  const visitedDestinations = useMemo(() => {
    const map = new Map<string, { destination: string; count: number; latestDate: string }>();
    for (const trip of completedTrips) {
      const dest = (trip.destination || '').trim();
      if (!dest) continue;
      const existing = map.get(dest);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(dest, {
          destination: dest,
          count: 1,
          latestDate: trip.endDate || trip.startDate,
        });
      }
    }
    return Array.from(map.values());
  }, [completedTrips]);

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return completedTrips.filter((trip) => {
      if (selectedDestination && (trip.destination || '').trim() !== selectedDestination) {
        return false;
      }
      if (!q) return true;
      return (
        trip.name?.toLowerCase().includes(q) ||
        trip.destination?.toLowerCase().includes(q)
      );
    });
  }, [completedTrips, selectedDestination, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
            Lịch sử chuyến đi
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Các địa điểm đã đi và những hành trình bạn đã hoàn thành
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm địa điểm, tên chuyến đi..."
            aria-label="Tìm trong lịch sử chuyến đi"
            className="h-10 w-full rounded-full border border-border-default bg-card pl-10 pr-9 text-sm text-ink-primary placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-muted hover:bg-surface hover:text-ink-primary cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-border-subtle bg-card p-4"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-error/25 bg-error-bg p-6 text-center space-y-3">
          <p className="text-sm font-medium text-error">
            Không thể tải lịch sử chuyến đi. Vui lòng thử lại.
          </p>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Thử lại
          </Button>
        </div>
      ) : completedTrips.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-card p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-ink-secondary">
            <History className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-ink-primary">
            Chưa có chuyến đi nào hoàn thành
          </h2>
          <p className="mx-auto max-w-md text-sm text-ink-secondary">
            Khi các chuyến đi kết thúc, danh sách địa điểm bạn đã ghé thăm sẽ được lưu lại tại đây.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              to="/home"
              className="inline-flex items-center justify-center rounded-full border border-border-default bg-card hover:bg-surface px-4 py-2 text-xs font-bold text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Về Trang chủ
            </Link>
            <Button variant="primary" size="sm" onClick={() => shell?.openCreateModal(null)}>
              Tạo chuyến đi mới
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Địa điểm đã đi */}
          {visitedDestinations.length > 0 && (
            <section aria-labelledby="visited-places-heading" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="visited-places-heading"
                  className="text-sm font-bold uppercase tracking-wider text-ink-secondary"
                >
                  Địa điểm đã đi ({visitedDestinations.length})
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDestination(null)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    selectedDestination === null
                      ? 'bg-ink-primary text-white'
                      : 'border border-border-default bg-card text-ink-secondary hover:bg-surface hover:text-ink-primary'
                  }`}
                >
                  <span>Tất cả</span>
                  <span className="opacity-75 tabular-nums">({completedTrips.length})</span>
                </button>

                {visitedDestinations.map((item) => {
                  const isActive = selectedDestination === item.destination;
                  return (
                    <button
                      key={item.destination}
                      type="button"
                      onClick={() =>
                        setSelectedDestination(isActive ? null : item.destination)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isActive
                          ? 'bg-secondary text-white'
                          : 'border border-border-default bg-card text-ink-primary hover:bg-surface'
                      }`}
                    >
                      <MapPin
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isActive ? 'text-white' : 'text-secondary'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.destination}</span>
                      {item.count > 1 && (
                        <span className="opacity-75 tabular-nums">· {item.count} lần</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Danh sách chuyến đi đã hoàn thành */}
          <section aria-labelledby="completed-trips-heading" className="space-y-3">
            <h2
              id="completed-trips-heading"
              className="text-sm font-bold uppercase tracking-wider text-ink-secondary"
            >
              Chuyến đi đã hoàn thành ({filteredTrips.length})
            </h2>

            {filteredTrips.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredTrips.map((trip) => (
                  <CompletedTripCard key={trip.id} trip={trip} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border-subtle bg-card p-8 text-center space-y-2">
                <p className="text-sm font-medium text-ink-secondary">
                  Không tìm thấy chuyến đi phù hợp với bộ lọc hiện tại.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDestination(null);
                  }}
                >
                  Xóa bộ lọc
                </Button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
