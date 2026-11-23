import React, { useState, useEffect } from 'react';
import {
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Clock,
  Trash2,
  Plus,
  Route,
} from 'lucide-react';
import type { ItineraryDay, ItineraryItemResponse } from '../types/planner.types';
import {
  formatDayDisplay,
  formatCostVND,
} from '../utils/formatters';
import {
  PlaceSearchDropdown,
  type SelectedPlaceData,
} from './PlaceSearchDropdown';

interface TimelineDaySectionProps {
  day: ItineraryDay;
  dayIndex: number;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onDeleteItem: (itemId: string) => void;
  onEditCost?: (item: ItineraryItemResponse) => void;
  onEditTime?: (item: ItineraryItemResponse) => void;
  onOpenAddItem: (dayId: string) => void;
  onOptimizeRoute?: (dayId: string) => void;
  onAddQuickItem?: (dayId: string, title: string, startTime: string, endTime: string) => void;
  onAttachPlaceToItem?: (itemId: string, place: SelectedPlaceData) => void;
  destinationQuery?: string;
  areaId?: string;
  latitude?: number;
  longitude?: number;
}

export const TimelineDaySection: React.FC<TimelineDaySectionProps> = ({
  day,
  dayIndex,
  isCollapsed,
  onToggleCollapse,
  onDeleteItem,
  onEditCost,
  onEditTime,
  onOpenAddItem,
  onOptimizeRoute,
  onAddQuickItem,
  onAttachPlaceToItem,
  destinationQuery,
  areaId,
  latitude,
  longitude,
}) => {
  const [activeItemMenuId, setActiveItemMenuId] = useState<string | null>(null);
  const [isDayMenuOpen, setIsDayMenuOpen] = useState(false);

  // Sort items sequentially by startTime or order
  const sortedItems = [...(day.items || [])].sort((a, b) => {
    if (a.startTime && b.startTime) {
      return a.startTime.localeCompare(b.startTime);
    }
    return (a.order || 0) - (b.order || 0);
  });

  // Helper to calculate default end time (1.5h after start)
  const calculateDefaultEndTime = (start: string) => {
    const [h, m] = start.split(':').map(Number);
    const endH = Math.min(23, (h || 8) + 1);
    const endM = m || 30;
    return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
  };

  // Inline Quick Add Bar States for this day
  const [quickTitle, setQuickTitle] = useState('');
  const [quickStart, setQuickStart] = useState('08:00');
  const [quickEnd, setQuickEnd] = useState('09:30');

  // Automatically update start time to match the end time of the last item in this day
  useEffect(() => {
    if (sortedItems.length > 0) {
      const last = sortedItems[sortedItems.length - 1];
      if (last.endTime) {
        setQuickStart(last.endTime);
        setQuickEnd(calculateDefaultEndTime(last.endTime));
      }
    } else {
      setQuickStart('08:00');
      setQuickEnd('09:30');
    }
  }, [sortedItems.length]);

  const handleQuickAddTitle = () => {
    if (!quickTitle.trim()) return;
    onAddQuickItem?.(day.id, quickTitle.trim(), quickStart, quickEnd);
    setQuickTitle('');
  };

  return (
    <div
      id={`day-${day.id}`}
      data-day-id={day.id}
      className="day-container space-y-4 scroll-mt-6 select-none"
    >
      {/* 1. Day Header Bar: Chevron + Title + Badge + More Options */}
      <div className="flex items-center justify-between py-1 group">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex items-center gap-2.5 text-left cursor-pointer hover:opacity-85 transition-opacity"
        >
          {isCollapsed ? (
            <ChevronRight className="h-5 w-5 text-slate-700 transition-transform" />
          ) : (
            <ChevronDown className="h-5 w-5 text-slate-700 transition-transform" />
          )}

          <h3 className="text-[17px] sm:text-[18px] font-bold text-slate-900 tracking-tight">
            {day.label || formatDayDisplay(day.date, day.dayNumber || dayIndex + 1)}
          </h3>

          <span className="text-[11px] font-bold text-[#ea580c] bg-[#fff1f0] border border-orange-100/80 px-2.5 py-0.5 rounded-full">
            {sortedItems.length} hoạt động
          </span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setIsDayMenuOpen(!isDayMenuOpen)}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Tùy chọn ngày"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {isDayMenuOpen && (
            <div
              className="absolute right-0 top-7 z-30 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1 text-xs text-slate-700 animate-in fade-in zoom-in-95 duration-150"
              onMouseLeave={() => setIsDayMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setIsDayMenuOpen(false);
                  onOpenAddItem(day.id);
                }}
                className="w-full text-left px-3 py-2 hover:bg-orange-50 hover:text-[#FF6500] flex items-center gap-2 font-medium cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[#FF6500]" />
                <span>Thêm hoạt động chi tiết</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDayMenuOpen(false);
                  onOptimizeRoute?.(day.id);
                }}
                className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Route className="h-3.5 w-3.5 text-slate-400" />
                <span>Tối ưu lộ trình (PRO)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Timeline Body (when not collapsed) */}
      {!isCollapsed && (
        <div className="pt-1">
          {/* Continuous Timeline Rail with Teal/Cyan Bullets */}
          <div className="relative pl-7 space-y-5">
            {/* Vertical line rail */}
            <div className="absolute left-[13px] top-2 bottom-5 w-[2px] bg-slate-200" />

            {/* List of existing activities in this day */}
            {sortedItems.map((item) => {
              const hasPlace = Boolean(
                (item.address && item.address.trim()) || (item.imageUrl && item.imageUrl.trim())
              );

              return (
                <div key={item.id} className="relative group/timeline-item">
                  {/* Teal/Cyan bullet point centered on the line */}
                  <div
                    className="absolute -left-[21px] top-1 w-3.5 h-3.5 rounded-full bg-[#5bbdc3] ring-4 ring-white shrink-0 z-10 shadow-2xs"
                    title={item.startTime || 'Mốc giờ'}
                  />

                  {/* Header: Time • Title ... More */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm sm:text-[15px]">
                        {item.startTime || '08:00'} – {item.endTime || '09:30'}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-700 font-medium text-sm">
                        {item.title}
                      </span>
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveItemMenuId(activeItemMenuId === item.id ? null : item.id)
                        }
                        className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                        title="Tùy chọn hoạt động"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>

                      {activeItemMenuId === item.id && (
                        <div
                          className="absolute right-0 top-6 z-20 w-36 bg-white border border-slate-200 rounded-xl shadow-lg py-1 text-xs text-slate-700 animate-in fade-in duration-100"
                          onMouseLeave={() => setActiveItemMenuId(null)}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveItemMenuId(null);
                              onEditTime?.(item);
                            }}
                            className="w-full text-left px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                          >
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            <span>Đổi giờ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveItemMenuId(null);
                              onDeleteItem(item.id);
                            }}
                            className="w-full text-left px-3 py-1.5 hover:bg-red-50 text-red-600 flex items-center gap-2 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                            <span>Xóa hoạt động</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* If has confirmed place: Render Activity Card */}
                  {hasPlace ? (
                    <div className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl p-4 shadow-xs hover:shadow-sm transition-all space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <h4 className="text-[15px] font-bold text-slate-900 leading-snug hover:text-[#FF6500] cursor-pointer transition-colors">
                            {item.title}
                          </h4>

                          {(item.address || item.note) && (
                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                              {item.address && item.note
                                ? `${item.address} • ${item.note}`
                                : item.address || item.note}
                            </p>
                          )}
                        </div>

                        {/* Thumbnail preview */}
                        {item.imageUrl ? (
                          <div className="w-24 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden shrink-0 border border-slate-100 bg-slate-100 shadow-2xs">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover group-hover/timeline-item:scale-105 transition-transform duration-300"
                              loading="lazy"
                            />
                          </div>
                        ) : null}
                      </div>

                      {/* Card Footer: Cost & Action */}
                      <div className="flex items-center justify-between pt-2.5 border-t border-slate-100/90 text-xs">
                        <div>
                          {item.costVND && item.costVND > 0 ? (
                            <button
                              type="button"
                              onClick={() => onEditCost?.(item)}
                              className="inline-flex items-center text-xs font-semibold text-blue-600 bg-blue-50/80 hover:bg-blue-100/70 border border-blue-100 px-3 py-1 rounded-xl transition-colors cursor-pointer"
                              title="Bấm để sửa chi phí"
                            >
                              {formatCostVND(item.costVND)}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onEditCost?.(item)}
                              className="inline-flex items-center text-xs font-medium text-slate-500 hover:text-slate-800 bg-slate-100/80 hover:bg-slate-200/70 px-3 py-1 rounded-xl transition-colors cursor-pointer"
                            >
                              + Thêm chi phí
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id)}
                            className="text-xs font-medium text-slate-400 hover:text-red-500 cursor-pointer transition-colors"
                          >
                            Xóa
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* If NO place yet: Render Place Search Bar to put into vote or select */
                    <div
                      className="pt-1 rounded-2xl transition-all"
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'copy';
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        try {
                          const rawData = e.dataTransfer.getData('application/json');
                          if (rawData) {
                            const data = JSON.parse(rawData);
                            onAttachPlaceToItem?.(item.id, {
                              title: data.title || data.name,
                              address: data.address,
                              imageUrl: data.imageUrl,
                              costVND: data.costVND,
                              category: data.category,
                            });
                          }
                        } catch (err) {
                          console.error('Drop to slot failed', err);
                        }
                      }}
                    >
                      <PlaceSearchDropdown
                        dayLabel={day.label}
                        startTime={item.startTime}
                        endTime={item.endTime}
                        slotTitle={item.title}
                        destinationQuery={destinationQuery}
                        areaId={areaId}
                        latitude={latitude}
                        longitude={longitude}
                        placeholder={`Tìm kiếm địa điểm thực tế từ máy chủ cho "${item.title}"...`}
                        onSelectPlace={(place) => {
                          onAttachPlaceToItem?.(item.id, place);
                        }}
                        onDeleteSlot={() => onDeleteItem(item.id)}
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Inline Add Activity Section at the end of this day (Default: Add activity without location) */}
            <div className="relative group/add-item pt-1">
              {/* Timeline outline node on the vertical line */}
              <div
                className="absolute -left-[21px] top-3.5 w-3.5 h-3.5 rounded-full border-2 border-[#5bbdc3] bg-white ring-4 ring-white shrink-0 z-10 flex items-center justify-center shadow-2xs"
                title="Thêm hoạt động mới vào ngày này"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-[#5bbdc3]" />
              </div>

              {/* Inline input bar: Start Time – End Time + Title input + Add Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:border-slate-300 transition-colors">
                {/* Time picker container */}
                <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 rounded-xl px-2.5 py-1.5 shadow-2xs shrink-0">
                  <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <input
                    type="time"
                    value={quickStart}
                    onChange={(e) => setQuickStart(e.target.value)}
                    className="bg-transparent focus:outline-none text-slate-800 font-bold text-xs cursor-pointer w-[66px]"
                    title="Giờ bắt đầu"
                  />
                  <span className="text-slate-400 font-normal text-xs">–</span>
                  <input
                    type="time"
                    value={quickEnd}
                    onChange={(e) => setQuickEnd(e.target.value)}
                    className="bg-transparent focus:outline-none text-slate-800 font-bold text-xs cursor-pointer w-[66px]"
                    title="Giờ kết thúc"
                  />
                </div>

                {/* Title input */}
                <div className="flex-1 flex items-center bg-white border border-slate-200/90 rounded-xl px-3 py-1.5 shadow-2xs focus-within:ring-2 focus-within:ring-orange-500/20 focus-within:border-orange-500 transition-all">
                  <input
                    type="text"
                    placeholder="Thêm hoạt động (VD: Ăn sáng, Nghỉ trưa, Họp đoàn)..."
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleQuickAddTitle();
                    }}
                    className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                {/* Add button */}
                <button
                  type="button"
                  onClick={handleQuickAddTitle}
                  disabled={!quickTitle.trim()}
                  className="bg-[#FF6500] hover:bg-[#E55A00] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Thêm</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
