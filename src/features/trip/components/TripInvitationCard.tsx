import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { formatDateRange, formatDaysCount, formatVND } from '@/utils/formatters';
import type { TripInvitationPreviewResponse } from '../types/trip.types';
import { MapPin, Calendar, Wallet, CheckCircle, ArrowRight, Users } from 'lucide-react';

export interface TripInvitationCardProps {
  preview: TripInvitationPreviewResponse;
  ctaLabel?: string;
  disabled?: boolean;
  onAccept: () => void;
  isLoading?: boolean;
}

const DEFAULT_INVITE_COVER =
  'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&auto=format&fit=crop&q=80';
const FALLBACK_INVITE_COVER = '/images/dest-sapa-800.jpg';

const ROLE_LABEL: Record<string, string> = {
  ORGANIZER: 'Trưởng nhóm',
  MEMBER: 'Thành viên',
  VIEWER: 'Người xem',
};

export function TripInvitationCard({
  preview,
  ctaLabel = 'Tham Gia Chuyến Đi Ngay',
  disabled = false,
  onAccept,
  isLoading = false,
}: TripInvitationCardProps) {
  const [coverSrc, setCoverSrc] = useState(DEFAULT_INVITE_COVER);
  const displayInviterName = preview.inviterName || 'Trưởng nhóm ViGo';
  const daysText = formatDaysCount(preview.startDate, preview.endDate);
  const roleText = ROLE_LABEL[preview.role] || 'Thành viên';

  return (
    <div className="w-full max-w-xl mx-auto overflow-hidden rounded-[28px] bg-card border border-border-default shadow-xl text-left">
      {/* Cover Image & Inviter Floating Badge */}
      <div className="relative h-64 sm:h-72 w-full bg-slate-100 overflow-hidden">
        <img
          src={coverSrc}
          alt={preview.tripName}
          onError={() => {
            if (coverSrc !== FALLBACK_INVITE_COVER) {
              setCoverSrc(FALLBACK_INVITE_COVER);
            }
          }}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/30 to-transparent" />

        {/* Inviter Info Header Bar */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5 rounded-full bg-slate-900/70 backdrop-blur-md px-3.5 py-1.5 text-white border border-white/20 shadow-md">
            <Avatar name={displayInviterName} size="sm" />
            <div className="text-xs font-semibold flex items-center gap-1">
              <span>{displayInviterName}</span>
              <CheckCircle className="h-3.5 w-3.5 text-primary fill-primary" />
            </div>
          </div>

          <Badge variant="orange" className="backdrop-blur-md font-bold">
            {daysText}
          </Badge>
        </div>

        {/* Title over cover image */}
        <div className="absolute bottom-4 left-4 right-4 text-white space-y-1.5">
          <div className="flex items-center gap-1.5 text-primary text-xs font-medium">
            <MapPin className="h-3.5 w-3.5" />
            <span>{preview.destination}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-snug drop-shadow-md">
            {preview.tripName}
          </h2>
        </div>
      </div>

      {/* Card Details Body */}
      <div className="p-6 sm:p-8 space-y-6">
        <p className="text-sm text-slate-600 leading-relaxed">
          {preview.role === 'VIEWER' ? (
            <>
              Bạn được mời tham gia chuyến đi với vai trò{' '}
              <strong className="text-slate-900">{roleText}</strong> để theo dõi lịch trình chi tiết, bản đồ lộ trình và bảng chi phí chung của nhóm ở chế độ chỉ xem.
            </>
          ) : (
            <>
              Bạn được mời tham gia chuyến đi với vai trò{' '}
              <strong className="text-slate-900">{roleText}</strong> để cùng bình chọn địa điểm, đồng thuận lịch trình và chia sẻ chi phí minh bạch.
            </>
          )}
        </p>

        {/* Trip Meta Grid */}
        <div className="grid grid-cols-2 gap-3.5">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-ink-primary" />
              Thời gian
            </div>
            <div className="text-sm font-bold text-slate-900 truncate">
              {formatDateRange(preview.startDate, preview.endDate)}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <Wallet className="h-3.5 w-3.5 text-ink-primary" />
              Ngân sách dự tính
            </div>
            <div className="text-sm font-bold text-slate-900 truncate">
              {formatVND(preview.estimatedBudget || 0)}
            </div>
          </div>
        </div>

        {/* Member Capacity */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-ink-primary" />
              Thành viên nhóm
            </div>
            <div className="text-xs text-slate-500">
              {preview.memberCount}/{preview.maxMembers} thành viên đã tham gia
            </div>
          </div>

          <Badge variant={preview.memberCount >= preview.maxMembers ? 'warning' : 'orange'}>
            {roleText}
          </Badge>
        </div>

        {/* CTA Button */}
        <div className="pt-2">
          <Button
            variant="cta"
            onClick={onAccept}
            isLoading={isLoading}
            disabled={disabled || isLoading}
            className="w-full text-base font-bold shadow-lg shadow-primary/20"
            rightIcon={<ArrowRight className="h-5 w-5" />}
          >
            {ctaLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
