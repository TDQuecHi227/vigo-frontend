import React, { useState } from 'react';
import { Sun, Utensils, Moon, Sunset, Plus } from 'lucide-react';
import type { ItineraryItemResponse, PlaceSearchResult } from '../types/planner.types';
import { ItineraryPlaceCard } from './ItineraryPlaceCard';
import { InlinePlaceSearch } from './InlinePlaceSearch';

interface TimeSlotBlockProps {
  sessionTitle: string; // e.g. "Buổi sáng • 08:00 - 12:00"
  sessionType: 'morning' | 'noon' | 'afternoon' | 'evening';
  items: ItineraryItemResponse[];
  startingOrder: number;
  onDeleteItem?: (itemId: string) => void;
  onEditTime?: (item: ItineraryItemResponse) => void;
  onAddPlaceFromSearch?: (place: PlaceSearchResult, sessionType: string) => void;
  onOpenVotingProposal?: (place: PlaceSearchResult) => void;
}

export const TimeSlotBlock: React.FC<TimeSlotBlockProps> = ({
  sessionTitle,
  sessionType,
  items,
  startingOrder,
  onDeleteItem,
  onEditTime,
  onAddPlaceFromSearch,
  onOpenVotingProposal,
}) => {
  const [showSearch, setShowSearch] = useState(false);

  const getSessionConfig = () => {
    switch (sessionType) {
      case 'morning':
        return {
          icon: <Sun className="h-4 w-4 text-orange-500" />,
          dotColor: 'bg-[#FF6500] ring-orange-100',
          textColor: 'text-orange-700',
        };
      case 'noon':
        return {
          icon: <Utensils className="h-4 w-4 text-amber-500" />,
          dotColor: 'bg-amber-500 ring-amber-100',
          textColor: 'text-amber-700',
        };
      case 'afternoon':
        return {
          icon: <Sunset className="h-4 w-4 text-orange-600" />,
          dotColor: 'bg-[#EA580C] ring-orange-200',
          textColor: 'text-orange-800',
        };
      case 'evening':
        return {
          icon: <Moon className="h-4 w-4 text-slate-800" />,
          dotColor: 'bg-slate-900 ring-slate-200',
          textColor: 'text-slate-900',
        };
    }
  };

  const config = getSessionConfig();

  return (
    <div className="relative pl-6 border-l-2 border-slate-200 ml-3 space-y-4 pb-2">
      {/* Node Dot on the Vertical Line */}
      <div
        className={`absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full ${config.dotColor} border-2 border-white ring-2`}
      />

      {/* Session Title Header */}
      <div className="flex items-center justify-between w-full mb-1">
        <div className="flex items-center gap-2">
          {config.icon}
          <span
            className={`text-[12px] font-extrabold uppercase tracking-wider ${config.textColor}`}
          >
            {sessionTitle}
          </span>
        </div>

        <button
          onClick={() => setShowSearch(!showSearch)}
          className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#FF6500] hover:bg-orange-50 px-2 py-0.5 rounded-md transition-colors"
        >
          <Plus className="h-3 w-3" />
          <span>{showSearch ? 'Đóng tìm kiếm' : 'Thêm địa điểm'}</span>
        </button>
      </div>

      {/* Items in this time slot */}
      <div className="space-y-3">
        {items.map((item, idx) => (
          <ItineraryPlaceCard
            key={item.id}
            item={item}
            orderNumber={startingOrder + idx}
            onDelete={onDeleteItem}
            onEditTime={onEditTime}
          />
        ))}

        {items.length === 0 && !showSearch && (
          <div className="p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center text-xs text-slate-400">
            Chưa có hoạt động nào trong khung giờ này.{' '}
            <button
              onClick={() => setShowSearch(true)}
              className="text-[#FF6500] font-semibold hover:underline"
            >
              + Thêm ngay
            </button>
          </div>
        )}

        {/* Inline Search Autocomplete if toggled */}
        {showSearch && (
          <InlinePlaceSearch
            targetTimeSlotLabel={sessionTitle}
            onSelectPlace={(place) => {
              onAddPlaceFromSearch?.(place, sessionType);
              setShowSearch(false);
            }}
            onOpenVotingProposal={onOpenVotingProposal}
          />
        )}
      </div>
    </div>
  );
};
