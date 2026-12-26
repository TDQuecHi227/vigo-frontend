import { Link } from 'react-router-dom';
import { useTripBalances } from '@/features/finance/hooks/useFinance';
import { useTripMembers } from '@/features/trip/hooks/useTrips';
import type { TripResponse } from '@/features/trip/types/trip.types';
import { AvatarGroup } from '@/components/ui/AvatarGroup';
import { FallbackImage } from '@/components/ui/FallbackImage';
import { formatVND, getTripDurationDays } from '@/utils/formatters';

export interface ActiveTripFinanceCardProps {
  trip: TripResponse | null;
}

export function ActiveTripFinanceCard({ trip }: ActiveTripFinanceCardProps) {
  const tripId = trip?.id ?? '';

  const { data: membersData } = useTripMembers(tripId);
  const { data: balances } = useTripBalances(tripId);

  if (!trip) {
    return (
      <section
        aria-label="Chi phí và nhóm chuyến đi"
        className="rounded-2xl border border-border-subtle bg-card p-5 shadow-sm text-center flex flex-col items-center justify-center gap-2 min-h-[180px]"
      >
        <h2 className="text-sm font-bold text-ink-primary">
          Chưa có trong chuyến đi nào
        </h2>
        <p className="text-xs text-ink-secondary leading-relaxed">
          Thông tin chi tiêu, số dư và thành viên nhóm sẽ hiển thị tại đây khi bạn tham gia hoặc tạo một chuyến đi.
        </p>
      </section>
    );
  }

  const members = membersData ?? trip.members ?? [];
  const avatarUsers = members.map((m) => ({
    id: m.userId,
    name: m.displayName || m.email || 'Thành viên',
    src: m.avatarUrl,
  }));
  const totalDays = getTripDurationDays(trip.startDate, trip.endDate);
  const totalSpent = balances?.totalSpent ?? 0;
  const myNet = balances?.myNetBalance ?? 0;

  const netText =
    myNet > 0
      ? `+${formatVND(myNet)}`
      : myNet < 0
        ? `-${formatVND(Math.abs(myNet))}`
        : formatVND(0);

  const netColorClass =
    myNet > 0
      ? 'text-secondary-hover'
      : myNet < 0
        ? 'text-primary'
        : 'text-ink-primary';

  return (
    <section
      aria-label={`Tóm tắt ${trip.name}`}
      className="rounded-2xl border border-border-subtle bg-card p-4 shadow-sm text-left space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            to={`/trips/${trip.id}`}
            className="inline-flex max-w-full items-center text-base font-bold text-ink-primary hover:text-primary transition-colors"
          >
            <span className="truncate">{trip.name}</span>
          </Link>
          <div className="mt-1 flex items-center gap-2">
            {avatarUsers.length > 0 && (
              <AvatarGroup users={avatarUsers} max={3} size="sm" />
            )}
            <span className="text-xs text-ink-secondary tabular-nums">
              {Math.max(1, members.length)} thành viên
            </span>
          </div>
        </div>
      </div>

      <div className="h-32 w-full overflow-hidden rounded-xl border border-border-subtle bg-secondary-soft">
        <FallbackImage
          src={trip.coverUrl}
          alt={trip.destination || trip.name}
          loading="lazy"
          className="h-full w-full"
        />
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold text-ink-secondary">Chi tiết:</div>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-surface p-2.5 text-center">
            <span className="block text-[11px] text-ink-secondary">Đã chi</span>
            <strong className="mt-0.5 block truncate text-xs sm:text-sm font-bold text-ink-primary tabular-nums">
              {formatVND(totalSpent)}
            </strong>
          </div>

          <div className="rounded-xl bg-surface p-2.5 text-center">
            <span className="block text-[11px] text-ink-secondary">Số dư</span>
            <strong className={`mt-0.5 block truncate text-xs sm:text-sm font-bold tabular-nums ${netColorClass}`}>
              {netText}
            </strong>
          </div>

          <div className="rounded-xl bg-surface p-2.5 text-center">
            <span className="block text-[11px] text-ink-secondary">Thời lượng</span>
            <strong className="mt-0.5 block text-xs sm:text-sm font-bold text-ink-primary tabular-nums">
              {totalDays} ngày
            </strong>
          </div>
        </div>
      </div>
    </section>
  );
}
