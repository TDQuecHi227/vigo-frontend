import { Link } from 'react-router-dom';
import type { TripResponse } from '../types/trip.types';
import { Badge } from '@/components/ui/Badge';
import { AvatarGroup } from '@/components/ui/AvatarGroup';
import { Button } from '@/components/ui/Button';
import { formatDateRange, formatDaysCount, formatVND } from '@/utils/formatters';
import { MapPin, Calendar, Wallet, ArrowRight, Trash2 } from 'lucide-react';

export interface TripCardProps {
  trip: TripResponse;
  onDelete?: (tripId: string) => void;
}

export function TripCard({ trip, onDelete }: TripCardProps) {
  const daysText = formatDaysCount(trip.startDate, trip.endDate);
  const avatarUsers = (trip.members || []).map((m) => ({
    id: m.userId,
    name: m.displayName || 'Thành viên',
    src: m.avatarUrl,
  }));

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-[20px] bg-white border border-[#E2E8F0] shadow-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
      {/* Cover Image & Badges */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        <img
          src={trip.coverUrl || 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&auto=format&fit=crop&q=80'}
          alt={trip.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/20 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
          <Badge variant="orange" className="backdrop-blur-xs font-semibold">
            {daysText || 'Chuyến đi'}
          </Badge>

          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (window.confirm(`Bạn có chắc chắn muốn xóa chuyến đi "${trip.name}"?`)) {
                  onDelete(trip.id);
                }
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors backdrop-blur-xs shadow-xs"
              title="Xóa chuyến đi"
              aria-label="Xóa chuyến đi"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Destination Chip on image */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-white text-xs font-medium drop-shadow-sm">
          <MapPin className="h-3.5 w-3.5 text-orange-400 shrink-0" />
          <span className="truncate max-w-[260px]">{trip.destination}</span>
        </div>
      </div>

      {/* Body Content */}
      <div className="flex flex-1 flex-col p-5 space-y-4">
        {/* Title */}
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900 line-clamp-1 group-hover:text-[#FF6500] transition-colors">
            <Link to={`/trips/${trip.id}`} className="hover:underline">
              {trip.name}
            </Link>
          </h3>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
          </p>
        </div>

        {/* Budget info */}
        <div className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-slate-50 border border-slate-100">
          <span className="text-slate-500 flex items-center gap-1">
            <Wallet className="h-3.5 w-3.5 text-[#FF6500]" />
            Ngân sách dự tính
          </span>
          <span className="font-bold text-slate-900">
            {formatVND(trip.estimatedBudget)}
          </span>
        </div>

        {/* Footer: Member avatars & CTA */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between mt-auto">
          <div>
            <AvatarGroup users={avatarUsers} max={3} size="sm" />
          </div>

          <Link to={`/trips/${trip.id}`}>
            <Button
              variant="primary"
              size="sm"
              className="text-xs px-3.5 py-1.5 rounded-full"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Kế hoạch
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

