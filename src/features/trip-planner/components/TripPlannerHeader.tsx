import React, { useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';
import {
  Calendar,
  Edit2,
  Image as ImageIcon,
  List,
  MoreHorizontal,
  Share2,
  UserPlus,
  Check,
} from 'lucide-react';

interface TripPlannerHeaderProps {
  tripId: string;
  tripName: string;
  startDate?: string;
  endDate?: string;
  onUpdateName?: (newName: string) => void;
  viewMode: 'photo' | 'list';
  onViewModeChange: (mode: 'photo' | 'list') => void;
}

export const TripPlannerHeader: React.FC<TripPlannerHeaderProps> = ({
  tripId,
  tripName,
  startDate,
  endDate,
  onUpdateName,
  viewMode,
  onViewModeChange,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState(tripName);

  const handleSaveName = () => {
    setIsEditing(false);
    if (nameInput.trim() && nameInput !== tripName) {
      onUpdateName?.(nameInput.trim());
      toast.success('Đã cập nhật tên chuyến đi');
    }
  };

  const handleShare = () => {
    const inviteLink = `${window.location.origin}/invitations/VIGO-${tripId}`;
    navigator.clipboard?.writeText(inviteLink);
    toast.success('Đã sao chép link mời bạn bè!', {
      description: 'Gửi link này để cùng tham gia lập kế hoạch thời gian thực.',
    });
  };

  const formatDateDisplay = () => {
    if (!startDate || !endDate) return '15/10 - 18/10';
    try {
      const s = new Date(startDate);
      const e = new Date(endDate);
      const sStr = `${s.getDate().toString().padStart(2, '0')}/${(s.getMonth() + 1).toString().padStart(2, '0')}`;
      const eStr = `${e.getDate().toString().padStart(2, '0')}/${(e.getMonth() + 1).toString().padStart(2, '0')}`;
      return `${sStr} - ${eStr}`;
    } catch {
      return '15/10 - 18/10';
    }
  };

  return (
    <header className="h-14 bg-white border-b border-slate-200/80 px-4 flex items-center justify-between shrink-0 z-20 shadow-[0_1px_2px_rgba(0,0,0,0.02)] select-none">
      {/* Left Area: Logo + Trip Name + Edit + Date Badge */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="pr-3 border-r border-slate-200 shrink-0">
          <BrandLogo to="/dashboard" />
        </div>

        <div className="flex items-center gap-2 min-w-0">
          {isEditing ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                  if (e.key === 'Escape') setIsEditing(false);
                }}
                autoFocus
                className="text-sm font-bold text-slate-900 border border-orange-500 rounded-lg px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              <button
                onClick={handleSaveName}
                className="p-1 rounded-md text-orange-600 hover:bg-orange-50 transition-colors"
                title="Lưu"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1.5 group px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors text-left truncate"
            >
              <span className="font-bold text-[14px] text-slate-900 truncate tracking-tight">
                {nameInput || tripName}
              </span>
              <Edit2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-700 shrink-0" />
            </button>
          )}

          <span className="text-slate-300 font-light">•</span>

          <div className="flex items-center gap-1 text-[12px] text-slate-600 font-medium px-2 py-0.5 rounded-md bg-slate-100/80 shrink-0">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>{formatDateDisplay()}</span>
          </div>
        </div>
      </div>

      {/* Right Area: View Mode + Multiplayer Avatars + Share CTA */}
      <div className="flex items-center gap-3 shrink-0">
        {/* View Mode Switcher */}
        <div className="hidden sm:inline-flex items-center bg-slate-100/80 border border-slate-200/80 rounded-xl p-0.5 shadow-sm">
          <button
            onClick={() => onViewModeChange('photo')}
            className={`flex items-center justify-center w-8 h-8 rounded-lg transition-colors ${
              viewMode === 'photo'
                ? 'bg-white shadow-sm text-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Chế độ lưới ảnh"
          >
            <ImageIcon className="h-4 w-4" />
          </button>
          <button
            onClick={() => onViewModeChange('list')}
            className={`flex items-center justify-center w-8 h-8 rounded-lg transition-colors ${
              viewMode === 'list'
                ? 'bg-white shadow-sm text-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Chế độ danh sách"
          >
            <List className="h-4 w-4" />
          </button>
        </div>

        {/* Real-time Multiplayer Collaborator Presence */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200/80">
          <div className="flex items-center -space-x-2 py-1 px-0.5" title="Thành viên đang online">
            {/* User (TH) */}
            <div className="relative z-50 cursor-pointer group" title="Bạn (TH) - Đang xem">
              <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white shadow-sm transition-transform group-hover:scale-105">
                TH
              </span>
              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-1.5 ring-white" />
            </div>

            {/* Minh */}
            <div className="relative z-40 cursor-pointer group" title="Minh (Online)">
              <span className="w-7 h-7 rounded-full bg-[#FF6500] text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white shadow-sm transition-transform group-hover:scale-105">
                M
              </span>
              <span className="absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full bg-emerald-500 ring-1 ring-white" />
            </div>

            {/* Lan */}
            <div className="relative z-30 cursor-pointer group" title="Lan (Online)">
              <span className="w-7 h-7 rounded-full bg-slate-700 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white shadow-sm transition-transform group-hover:scale-105">
                L
              </span>
              <span className="absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full bg-emerald-500 ring-1 ring-white" />
            </div>

            {/* +2 Others */}
            <div className="relative z-20 cursor-pointer group ml-1" title="2 người khác">
              <span className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center ring-2 ring-white border border-slate-200 shadow-sm transition-all group-hover:scale-105">
                +2
              </span>
            </div>
          </div>

          <button
            onClick={handleShare}
            className="flex items-center justify-center w-7 h-7 rounded-full border border-dashed border-slate-300 text-slate-500 hover:text-[#FF6500] hover:border-orange-500 hover:bg-orange-50/60 transition-colors shadow-sm shrink-0"
            title="Mời thêm thành viên"
          >
            <UserPlus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Share CTA Button */}
        <Button
          variant="primary"
          size="sm"
          onClick={handleShare}
          leftIcon={<Share2 className="h-3.5 w-3.5" />}
          className="rounded-full px-3.5 py-1.5 text-xs font-bold shadow-sm"
        >
          Chia sẻ
        </Button>

        {/* Options */}
        <button
          className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          title="Tùy chọn khác"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
