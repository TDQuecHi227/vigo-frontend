import React, { useEffect, useRef, useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { ActivityLogButton } from '@/features/activity-log/components/ActivityLogButton';
import { useTripMembers } from '@/features/trip/hooks/useTrips';
import { TripMembersModal } from '@/features/trip/components/TripMembersModal';
import { ReportModal } from '@/features/moderation/components/ReportModal';
import type { TripRole } from '@/features/trip/types/trip.types';
import {
  Calendar,
  Edit2,
  Flag,
  Image as ImageIcon,
  List,
  Lock,
  MoreVertical,
  Share2,
  Check,
} from 'lucide-react';

interface TripPlannerHeaderProps {
  tripId: string;
  tripName: string;
  startDate?: string;
  endDate?: string;
  currentUserRole?: TripRole;
  canEditTrip?: boolean;
  isEditLocked?: boolean;
  onUpdateName?: (newName: string) => Promise<void> | void;
  onOpenEditDateRange?: () => void;
  viewMode: 'photo' | 'list';
  onViewModeChange: (mode: 'photo' | 'list') => void;
}

export const TripPlannerHeader: React.FC<TripPlannerHeaderProps> = ({
  tripId,
  tripName,
  startDate,
  endDate,
  currentUserRole,
  canEditTrip = false,
  isEditLocked = false,
  onUpdateName,
  onOpenEditDateRange,
  viewMode,
  onViewModeChange,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState(tripName);
  const [isSavingName, setIsSavingName] = useState(false);
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isOverflowOpen, setIsOverflowOpen] = useState(false);
  const overflowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOverflowOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (overflowRef.current && !overflowRef.current.contains(event.target as Node)) {
        setIsOverflowOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOverflowOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOverflowOpen]);

  const { data: members = [] } = useTripMembers(tripId);
  const canInvite =
    !isEditLocked &&
    (currentUserRole === 'ORGANIZER' || currentUserRole === 'MEMBER');

  const handleSaveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed || trimmed === tripName) {
      setNameInput(tripName);
      setIsEditing(false);
      return;
    }
    setIsSavingName(true);
    try {
      await onUpdateName?.(trimmed);
      setIsEditing(false);
    } catch {
      setNameInput(tripName);
    } finally {
      setIsSavingName(false);
    }
  };

  const formatDateDisplay = () => {
    if (!startDate || !endDate) return 'Chưa đặt ngày';
    try {
      const s = new Date(startDate);
      const e = new Date(endDate);
      const sStr = `${s.getDate().toString().padStart(2, '0')}/${(s.getMonth() + 1).toString().padStart(2, '0')}`;
      const eStr = `${e.getDate().toString().padStart(2, '0')}/${(e.getMonth() + 1).toString().padStart(2, '0')}`;
      return `${sStr} - ${eStr}`;
    } catch {
      return 'Chưa đặt ngày';
    }
  };

  return (
    <header className="min-h-14 sm:h-14 bg-white border-b border-border-default px-3 sm:px-4 py-2 sm:py-0 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 shrink-0 z-30 shadow-sm select-none">
      {/* Left Area: Logo + Trip Name + Edit + Date Badge */}
      <div className="flex w-full sm:w-auto sm:flex-1 items-center gap-2 sm:gap-3 min-w-0">
        <div className="pr-2 sm:pr-3 border-r border-border-default shrink-0">
          <BrandLogo to="/home" imgClassName="h-6 sm:h-9" />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
          {isEditing && canEditTrip ? (
            <div className="flex min-w-0 max-w-full items-center gap-1.5">
              <input
                type="text"
                value={nameInput}
                disabled={isSavingName}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSaveName();
                  if (e.key === 'Escape') {
                    setNameInput(tripName);
                    setIsEditing(false);
                  }
                }}
                autoFocus
                className="w-full min-w-0 text-sm font-bold text-ink-primary border border-primary rounded-lg px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
              />
              <button
                type="button"
                disabled={isSavingName}
                onClick={() => void handleSaveName()}
                className="p-1 rounded-md text-ink-primary hover:bg-secondary-soft transition-colors disabled:opacity-50"
                title="Lưu"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          ) : canEditTrip ? (
            <button
              onClick={() => {
                setNameInput(tripName);
                setIsEditing(true);
              }}
              className="flex items-center gap-1.5 group px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors text-left truncate"
            >
              <span className="font-bold text-[14px] text-slate-900 truncate tracking-tight">
                {tripName}
              </span>
              <Edit2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-700 shrink-0" />
            </button>
          ) : (
            <span className="font-bold text-[14px] text-slate-900 truncate tracking-tight px-2 py-1">
              {tripName}
            </span>
          )}

          <span className="hidden sm:inline text-slate-300 font-light">•</span>

          {onOpenEditDateRange ? (
            <button
              type="button"
              onClick={onOpenEditDateRange}
              className="flex items-center gap-1 text-[12px] text-slate-600 hover:text-slate-900 font-medium px-2 py-0.5 rounded-md bg-slate-100/80 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
              title="Nhấn để đổi khoảng ngày chuyến đi"
            >
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>{formatDateDisplay()}</span>
            </button>
          ) : (
            <div className="flex items-center gap-1 text-[12px] text-slate-600 font-medium px-2 py-0.5 rounded-md bg-slate-100/80 shrink-0">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>{formatDateDisplay()}</span>
            </div>
          )}

          {isEditLocked ? (
            <span
              title="Chuyến đi đã kết thúc quá 3 ngày nên không thể chỉnh sửa"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-secondary bg-surface border border-border-default px-2.5 py-0.5 rounded-full shrink-0"
            >
              <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Đã khóa chỉnh sửa</span>
            </span>
          ) : (
            currentUserRole === 'VIEWER' && (
              <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full shrink-0">
                Chỉ xem
              </span>
            )
          )}
        </div>
      </div>

      {/* Right Area: View Mode + Multiplayer Avatars + Share CTA */}
      <div className="ml-auto flex items-center gap-2 sm:gap-3 shrink-0">
        <NotificationBell />
        <ActivityLogButton tripId={tripId} tripName={tripName} members={members} />
        {/* View Mode Switcher */}
        <div className="hidden sm:inline-flex items-center bg-surface border border-border-default rounded-xl p-0.5 shadow-sm">
          <button
            type="button"
            onClick={() => onViewModeChange('photo')}
            className={`relative group flex items-center justify-center min-h-10 min-w-10 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              viewMode === 'photo'
                ? 'bg-card shadow-sm text-ink-primary'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
            aria-label="Hiển thị hình ảnh"
          >
            <ImageIcon className="h-4 w-4" />
            <span className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2.5 py-1 rounded-lg bg-ink-primary text-white text-[11px] font-medium whitespace-nowrap shadow-md opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 z-50">
              Hiển thị hình ảnh
            </span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            className={`relative group flex items-center justify-center min-h-10 min-w-10 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              viewMode === 'list'
                ? 'bg-card shadow-sm text-ink-primary'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
            aria-label="Xem gọn"
          >
            <List className="h-4 w-4" />
            <span className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2.5 py-1 rounded-lg bg-ink-primary text-white text-[11px] font-medium whitespace-nowrap shadow-md opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 z-50">
              Xem gọn
            </span>
          </button>
        </div>

        {/* Real-time Multiplayer Collaborator Presence */}
        <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-border-default">
          <button
            type="button"
            onClick={() => setIsMembersModalOpen(true)}
            aria-label="Quản lý thành viên chuyến đi"
            className="flex items-center -space-x-2 min-h-10 py-1 px-1.5 rounded-full cursor-pointer hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            title="Quản lý thành viên chuyến đi"
          >
            {members.length > 0 ? (
              <>
                {members.slice(0, 3).map((m, idx) => {
                  const name = m.displayName || m.email?.split('@')[0] || 'Member';
                  const initial = name.charAt(0).toUpperCase();
                  const colors = ['bg-primary', 'bg-secondary text-white', 'bg-ink-primary'];
                  return (
                    <div
                      key={m.id || idx}
                      className="relative z-40 group"
                      title={`${name} (${m.role})`}
                    >
                      {m.avatarUrl ? (
                        <img
                          src={m.avatarUrl}
                          alt={name}
                          className="w-7 h-7 rounded-full object-cover ring-2 ring-white shadow-sm"
                        />
                      ) : (
                        <span
                          className={`w-7 h-7 rounded-full ${colors[idx % colors.length]} text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white shadow-sm transition-transform group-hover:scale-105`}
                        >
                          {initial}
                        </span>
                      )}
                    </div>
                  );
                })}
                {members.length > 3 && (
                  <div className="relative z-20 ml-1" title={`${members.length - 3} người khác`}>
                    <span className="w-7 h-7 rounded-full bg-surface hover:bg-border-subtle text-ink-primary text-[11px] font-bold flex items-center justify-center ring-2 ring-white border border-border-default shadow-sm transition-all">
                      +{members.length - 3}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <span className="text-xs text-ink-secondary">1 thành viên</span>
            )}
          </button>
        </div>

        {/* Share CTA Button */}
        {canInvite && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsMembersModalOpen(true)}
            leftIcon={<Share2 className="h-3.5 w-3.5" />}
            className="rounded-full px-3.5 py-1.5 text-xs font-bold shadow-sm min-h-10"
          >
            Mời bạn
          </Button>
        )}

        {/* Overflow Menu (Report Trip for non-Organizers) */}
        {currentUserRole !== 'ORGANIZER' && (
          <div ref={overflowRef} className="relative">
            <button
              type="button"
              onClick={() => setIsOverflowOpen((prev) => !prev)}
              aria-expanded={isOverflowOpen}
              aria-haspopup="menu"
              aria-label="Tùy chọn chuyến đi"
              title="Tùy chọn chuyến đi"
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-border-subtle bg-card text-ink-secondary hover:bg-surface hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <MoreVertical className="h-4 w-4" aria-hidden="true" />
            </button>

            {isOverflowOpen && (
              <div
                role="menu"
                aria-label="Tùy chọn chuyến đi"
                className="absolute right-0 mt-1.5 w-48 rounded-xl border border-border-default bg-card p-1.5 shadow-lg z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsOverflowOpen(false);
                    setIsReportModalOpen(true);
                  }}
                  className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink-primary hover:bg-surface transition-colors cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5 text-warning shrink-0" aria-hidden="true" />
                  <span>Báo cáo chuyến đi</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Member Management Modal */}
      <TripMembersModal
        tripId={tripId}
        isOpen={isMembersModalOpen}
        onClose={() => setIsMembersModalOpen(false)}
      />

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        targetType="TRIP"
        targetId={tripId}
        targetLabel={tripName}
      />
    </header>
  );
};
