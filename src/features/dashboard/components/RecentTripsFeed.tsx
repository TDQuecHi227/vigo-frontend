import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';
import { MoreVertical, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import { useTrips, useDeleteTrip, useTripMembers } from '@/features/trip/hooks/useTrips';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { resolveTripPermissions } from '@/features/trip/utils/tripPermissions';
import { useDashboardShell } from '@/layouts/dashboardShellContext';
import { getTripTimeBucket } from '../utils/tripTimeBucket';
import { TripMembersModal } from '@/features/trip/components/TripMembersModal';
import type { TripResponse } from '@/features/trip/types/trip.types';
import { AvatarGroup } from '@/components/ui/AvatarGroup';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { formatVND } from '@/utils/formatters';

export interface RecentTripsFeedProps {
  searchQuery?: string;
  onClearSearch?: () => void;
}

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

function DashboardTripCard({
  trip,
  status,
  isHighlighted,
  onShare,
  onDeleteRequest,
}: {
  trip: TripResponse;
  status: 'ongoing' | 'upcoming' | 'completed';
  isHighlighted: boolean;
  onShare: (trip: TripResponse) => void;
  onDeleteRequest: (trip: TripResponse) => void;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [coverSrc, setCoverSrc] = useState(trip.coverUrl || DEFAULT_TRIP_COVER);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const currentUserId = useAuthStore((state) => state.user?.id);
  const { data: membersData, isLoading: isMembersLoading } = useTripMembers(trip.id);
  const permissions = resolveTripPermissions(membersData, currentUserId, isMembersLoading);
  const canShowMenu = permissions.canInvite || permissions.canDeleteTrip;
  const { dayNum, monthLabel, totalDays } = getTripDateBadges(trip.startDate, trip.endDate);
  const members = membersData ?? trip.members ?? [];
  const avatarUsers = members.map((m) => ({
    id: m.userId,
    name: m.displayName || m.email || 'Thành viên',
    src: m.avatarUrl,
  }));

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isMenuOpen]);

  const statusText =
    status === 'ongoing'
      ? 'Đang diễn ra'
      : status === 'completed'
        ? 'Đã qua'
        : 'Đang lên kế hoạch';

  return (
    <article
      className={`group relative flex flex-col gap-2.5 rounded-2xl border p-3 transition-[transform,background-color,box-shadow,opacity] duration-200 hover:-translate-y-0.5 ${
        isHighlighted
          ? 'border-border-subtle/60 bg-card shadow-[0_10px_28px_-6px_rgba(34,34,34,0.12),0_4px_10px_-4px_rgba(34,34,34,0.06)] hover:shadow-[0_14px_32px_-6px_rgba(34,34,34,0.15),0_6px_14px_-4px_rgba(34,34,34,0.08)]'
          : 'border-border-default bg-surface/55 shadow-none opacity-85 hover:opacity-100 hover:bg-card hover:shadow-sm'
      }`}
    >
      {/* Top Row: Thumbnail + Date Pill + 3-Dot Menu */}
      <div className="flex items-start justify-between gap-2">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-secondary-soft border border-border-subtle">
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
          <div
            className={`inline-flex items-center gap-2 rounded-xl px-2.5 py-1 text-center leading-tight ${
              isHighlighted
                ? 'bg-primary text-white'
                : 'bg-surface text-ink-primary border border-border-subtle'
            }`}
          >
            <div>
              <strong className="block text-xs font-bold tabular-nums">{dayNum}</strong>
              <span className="text-[10px] font-semibold opacity-90">{monthLabel}</span>
            </div>
            <span
              aria-hidden="true"
              className={`h-5 w-px ${isHighlighted ? 'bg-white/25' : 'bg-border-default'}`}
            />
            <div>
              <strong className="block text-xs font-bold tabular-nums">{totalDays}</strong>
              <span className="text-[10px] font-semibold opacity-90">Ngày</span>
            </div>
          </div>

          {/* 3-Dot Action Menu (Organizer & Member for invite; Organizer only for delete) */}
          {canShowMenu && (
            <div
              ref={menuContainerRef}
              className="relative z-20"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                ref={menuButtonRef}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsMenuOpen((prev) => !prev);
                }}
                aria-expanded={isMenuOpen}
                aria-haspopup="menu"
                aria-label={`Tùy chọn chuyến đi ${trip.name}`}
                title="Tùy chọn chuyến đi"
                className="inline-flex size-8 items-center justify-center rounded-full border border-border-subtle bg-card text-ink-secondary hover:bg-surface hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <MoreVertical className="h-4 w-4" aria-hidden="true" />
              </button>

              {isMenuOpen && (
                <div
                  role="menu"
                  aria-label={`Thao tác cho ${trip.name}`}
                  className="absolute right-0 mt-1.5 w-48 rounded-xl border border-border-default bg-card p-1.5 shadow-lg text-left z-30"
                >
                  {permissions.canInvite && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsMenuOpen(false);
                        onShare(trip);
                      }}
                      className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink-primary hover:bg-surface transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-secondary shrink-0" aria-hidden="true" />
                      <span>Chia sẻ (Mời thành viên)</span>
                    </button>
                  )}

                  {permissions.canDeleteTrip && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsMenuOpen(false);
                        onDeleteRequest(trip);
                      }}
                      className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-error hover:bg-error-bg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Xóa chuyến đi</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Middle: Trip Title & Destination */}
      <div className="min-w-0 text-left">
        <h3 className="text-base font-bold leading-snug text-ink-primary line-clamp-1">
          <Link
            to={`/trips/${trip.id}`}
            className="rounded after:absolute after:inset-0 after:z-10 group-hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {trip.name}
          </Link>
        </h3>
        <p className="mt-0.5 truncate text-xs font-medium text-ink-secondary">
          {trip.destination} · {statusText}
        </p>
      </div>

      {/* Bottom: Budget + Member Avatars */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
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

export function RecentTripsFeed({
  searchQuery = '',
  onClearSearch,
}: RecentTripsFeedProps) {
  const shell = useDashboardShell();
  const [deletingTrip, setDeletingTrip] = useState<TripResponse | null>(null);
  const [sharingTrip, setSharingTrip] = useState<TripResponse | null>(null);
  const [nowTs] = useState(() => Date.now());
  const { data, isLoading, isError, refetch } = useTrips();
  const { mutate: deleteTrip, isPending: isDeleting } = useDeleteTrip();

  const allTrips = useMemo(() => data?.content || [], [data?.content]);

  // Sort: ongoing trips first (closest startDate), then upcoming trips by nearest startDate
  const activeSortedTrips = useMemo(() => {
    return allTrips
      .map((trip) => ({ trip, ...getTripTimeBucket(trip, nowTs) }))
      .filter((item) => item.status === 'ongoing' || item.status === 'upcoming')
      .sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === 'ongoing' ? -1 : 1;
        }
        return a.startTs - b.startTs;
      });
  }, [allTrips, nowTs]);

  const trimmedQuery = searchQuery.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();

  const visibleTrips = useMemo(() => {
    if (normalizedQuery) {
      return allTrips
        .map((trip) => ({ trip, ...getTripTimeBucket(trip, nowTs) }))
        .filter(({ trip }) => {
          const matchName = trip.name?.toLowerCase().includes(normalizedQuery);
          const matchDest = trip.destination?.toLowerCase().includes(normalizedQuery);
          return matchName || matchDest;
        })
        .sort((a, b) => {
          const order = { ongoing: 0, upcoming: 1, completed: 2 };
          if (order[a.status] !== order[b.status]) {
            return order[a.status] - order[b.status];
          }
          return a.startTs - b.startTs;
        });
    }

    return activeSortedTrips.slice(0, 2);
  }, [normalizedQuery, allTrips, nowTs, activeSortedTrips]);

  return (
    <section
      id="trips-section"
      aria-label="Chuyến đi sắp tới"
      className="space-y-3 text-left"
    >
      {/* Section Header */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink-primary">
            {trimmedQuery ? 'Kết quả tìm kiếm' : 'Chuyến đi sắp tới'}
          </h2>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {trimmedQuery
              ? `Các chuyến đi khớp với "${trimmedQuery}"`
              : 'Theo dõi lịch trình và ngân sách đã lên kế hoạch'}
          </p>
        </div>
      </div>

      {/* Active Search Match Count */}
      {!isLoading && !isError && trimmedQuery.length > 0 && allTrips.length > 0 && visibleTrips.length > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-secondary/40 bg-secondary-soft/40 px-4 py-2.5 text-xs sm:text-sm text-ink-primary"
        >
          <span className="inline-flex items-center gap-1.5">
            <Search className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
            <span>
              Tìm thấy <strong className="font-bold tabular-nums">{visibleTrips.length}</strong> chuyến đi cho &ldquo;{trimmedQuery}&rdquo;
            </span>
          </span>
          {onClearSearch && (
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex min-h-9 items-center gap-1 font-bold text-primary hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-2"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Xóa tìm kiếm</span>
            </button>
          )}
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-44 rounded-2xl bg-surface animate-pulse border border-border-default"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="rounded-2xl border border-error/30 bg-error-bg px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm font-semibold text-error">
            Không thể tải danh sách chuyến đi.
          </p>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Thử lại
          </Button>
        </div>
      )}

      {/* Compact Empty State */}
      {!isLoading && !isError && visibleTrips.length === 0 && (
        allTrips.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border border-border-subtle bg-card px-6 py-6 flex flex-col items-center text-center gap-3.5 shadow-sm">
            <div className="space-y-1.5">
              <p className="text-base font-bold text-ink-primary">
                Bạn chưa có chuyến đi nào
              </p>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Bắt đầu tạo chuyến đi để mời bạn bè cùng bình chọn và chia chi phí, hoặc tham khảo nhanh lịch trình mẫu bên dưới.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {shell && (
                <button
                  type="button"
                  onClick={() => shell.openCreateModal(null)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary hover:bg-primary-hover active:bg-primary-active active:scale-[0.98] px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition-[transform,background-color] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tạo chuyến đi mới</span>
                </button>
              )}
              <Link
                to="/templates"
                className="inline-flex min-h-[40px] items-center whitespace-nowrap px-2 text-xs sm:text-sm font-bold text-primary hover:text-primary-hover hover:underline"
              >
                Xem lịch trình mẫu
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border-subtle bg-card px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
            <p className="text-sm font-semibold text-ink-primary">
              {trimmedQuery
                ? `Không tìm thấy chuyến đi nào khớp với "${trimmedQuery}".`
                : 'Hiện chưa có chuyến đi nào đang diễn ra hoặc sắp tới.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {trimmedQuery && onClearSearch ? (
                <Button variant="secondary" size="sm" onClick={onClearSearch}>
                  Xóa tìm kiếm
                </Button>
              ) : (
                <>
                  <Link
                    to="/trip-history"
                    className="inline-flex min-h-[36px] items-center rounded-full border border-border-default bg-surface px-3.5 text-xs font-bold text-ink-primary hover:bg-card transition-colors"
                  >
                    Xem lịch sử chuyến đi
                  </Link>
                  {shell && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => shell.openCreateModal(null)}
                    >
                      Tạo chuyến đi mới
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        )
      )}

      {/* Trips Bento Grid (Left-to-right sorted by nearest date) */}
      {!isLoading && !isError && visibleTrips.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-[560px]">
          {visibleTrips.map(({ trip, status }, index) => (
            <DashboardTripCard
              key={trip.id}
              trip={trip}
              status={status}
              isHighlighted={index === 0 && status !== 'completed'}
              onShare={(selected) => setSharingTrip(selected)}
              onDeleteRequest={(selected) => setDeletingTrip(selected)}
            />
          ))}
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingTrip)}
        onClose={() => {
          if (!isDeleting) setDeletingTrip(null);
        }}
        title="Xóa chuyến đi?"
        description={
          deletingTrip
            ? `Chuyến đi "${deletingTrip.name}" cùng toàn bộ lịch trình, bình chọn, bình luận, chi phí và album ảnh thuộc chuyến sẽ bị xóa vĩnh viễn và không thể khôi phục.`
            : undefined
        }
        maxWidth="sm"
      >
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            variant="secondary"
            size="md"
            onClick={() => setDeletingTrip(null)}
            disabled={isDeleting}
          >
            Hủy
          </Button>
          <Button
            variant="danger"
            size="md"
            isLoading={isDeleting}
            onClick={() => {
              if (!deletingTrip) return;
              deleteTrip(deletingTrip.id, {
                onSuccess: () => setDeletingTrip(null),
              });
            }}
          >
            Xóa chuyến đi
          </Button>
        </div>
      </Modal>

      {/* Share / Invite Members Modal */}
      {sharingTrip && (
        <TripMembersModal
          key={sharingTrip.id}
          tripId={sharingTrip.id}
          isOpen
          onClose={() => setSharingTrip(null)}
          initialTab="invite"
        />
      )}
    </section>
  );
}
