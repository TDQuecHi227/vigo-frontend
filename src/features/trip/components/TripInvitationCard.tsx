import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { AvatarGroup } from '@/components/ui/AvatarGroup';
import { formatDateRange, formatDaysCount, formatVND } from '@/utils/formatters';
import type { TripResponse } from '../types/trip.types';
import { MapPin, Calendar, Wallet, CheckCircle, ArrowRight } from 'lucide-react';

export interface TripInvitationCardProps {
  trip: TripResponse;
  inviterName?: string;
  inviterAvatar?: string;
  onAccept: () => void;
  isLoading?: boolean;
}

export function TripInvitationCard({
  trip,
  inviterName,
  inviterAvatar,
  onAccept,
  isLoading = false,
}: TripInvitationCardProps) {
  const organizer = (trip.members || []).find((m) => m.role === 'ORGANIZER');
  const displayInviterName = inviterName || organizer?.displayName || 'Trưởng nhóm ViGo';
  const displayInviterAvatar = inviterAvatar || organizer?.avatarUrl;

  const companionUsers = (trip.members || []).map((m) => ({
    id: m.userId,
    name: m.displayName || 'Thành viên',
    src: m.avatarUrl,
  }));

  const daysText = formatDaysCount(trip.startDate, trip.endDate);

  return (
    <div className="w-full max-w-xl mx-auto overflow-hidden rounded-[28px] bg-white border border-[#E2E8F0] shadow-xl text-left">
      {/* Cover Image & Inviter Floating Badge */}
      <div className="relative h-64 sm:h-72 w-full bg-slate-100 overflow-hidden">
        <img
          src={trip.coverUrl || 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&auto=format&fit=crop&q=80'}
          alt={trip.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/30 to-transparent" />

        {/* Inviter Info Header Bar */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5 rounded-full bg-slate-900/70 backdrop-blur-md px-3.5 py-1.5 text-white border border-white/20 shadow-md">
            <Avatar src={displayInviterAvatar} name={displayInviterName} size="sm" />
            <div className="text-xs font-semibold flex items-center gap-1">
              <span>{displayInviterName}</span>
              <CheckCircle className="h-3.5 w-3.5 text-orange-400 fill-orange-400" />
            </div>
          </div>

          <Badge variant="orange" className="backdrop-blur-md font-bold">
            {daysText}
          </Badge>
        </div>

        {/* Title over cover image */}
        <div className="absolute bottom-4 left-4 right-4 text-white space-y-1.5">
          <div className="flex items-center gap-1.5 text-orange-400 text-xs font-medium">
            <MapPin className="h-3.5 w-3.5" />
            <span>{trip.destination}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-snug drop-shadow-md">
            {trip.name}
          </h2>
        </div>
      </div>

      {/* Card Details Body */}
      <div className="p-6 sm:p-8 space-y-6">
        {/* Invitation note */}
        <p className="text-sm text-slate-600 leading-relaxed">
          Bạn được mời tham gia chuyến đi này để cùng bình chọn các địa điểm yêu thích, đồng thuận mốc giờ và chia sẻ chi phí một cách minh bạch.
        </p>

        {/* Trip Meta Grid */}
        <div className="grid grid-cols-2 gap-3.5">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[#FF6500]" />
              Thời gian
            </div>
            <div className="text-sm font-bold text-slate-900 truncate">
              {formatDateRange(trip.startDate, trip.endDate)}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <Wallet className="h-3.5 w-3.5 text-[#FF6500]" />
              Ngân sách dự tính
            </div>
            <div className="text-sm font-bold text-slate-900 truncate">
              {formatVND(trip.estimatedBudget)}
            </div>
          </div>
        </div>

        {/* Companion Avatars */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-slate-800">Bạn đồng hành</div>
            <div className="text-xs text-slate-500">
              {companionUsers.length} thành viên đã tham gia
            </div>
          </div>

          <AvatarGroup users={companionUsers} max={4} size="md" />
        </div>

        {/* CTA Button */}
        <div className="pt-2">
          <Button
            variant="cta"
            onClick={onAccept}
            isLoading={isLoading}
            className="w-full text-base font-bold shadow-lg shadow-orange-500/25"
            rightIcon={<ArrowRight className="h-5 w-5" />}
          >
            Tham Gia Chuyến Đi Ngay
          </Button>
        </div>
      </div>
    </div>
  );
}

