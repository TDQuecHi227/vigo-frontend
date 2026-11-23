import React from 'react';
import {
  Clock,
  Footprints,
  DollarSign,
  Vote,
} from 'lucide-react';
import type { ItineraryItemResponse } from '../types/planner.types';

interface ItineraryPlaceCardProps {
  item: ItineraryItemResponse;
  orderNumber: number;
  onEditTime?: (item: ItineraryItemResponse) => void;
  onDelete?: (itemId: string) => void;
  onAddExpense?: (item: ItineraryItemResponse) => void;
}

export const ItineraryPlaceCard: React.FC<ItineraryPlaceCardProps> = ({
  item,
  orderNumber,
  onEditTime,
  onDelete,
  onAddExpense,
}) => {
  const formatVND = (amount: number) => {
    return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
  };

  return (
    <div className="space-y-2">
      {/* Main Place Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-sm hover:border-orange-300 hover:shadow-md transition-all flex flex-col justify-between relative group/item">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {/* Number Pin in Orange */}
            <span className="w-6 h-6 rounded-full bg-[#FF6500] text-white font-bold text-[12px] flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              {orderNumber}
            </span>

            <div className="min-w-0 pr-1 space-y-1">
              {/* Timing & Category Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                {item.startTime && (
                  <span className="text-[11px] font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-slate-500" />
                    <span>
                      {item.startTime} {item.endTime ? `- ${item.endTime}` : ''}
                    </span>
                  </span>
                )}
                {item.category && (
                  <span className="text-[11px] font-semibold text-[#EA580C] bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200/60">
                    {item.category}
                  </span>
                )}
              </div>

              {/* Title & Notes */}
              <h4 className="text-[14px] font-bold text-slate-900 leading-snug hover:text-[#FF6500] cursor-pointer transition-colors">
                {item.title}
              </h4>
              {item.note && (
                <p className="text-[12px] text-slate-500 leading-relaxed line-clamp-2">
                  {item.note}
                </p>
              )}
            </div>
          </div>

          {/* Thumbnail Preview */}
          {item.imageUrl && (
            <div className="w-24 h-16 rounded-xl overflow-hidden shrink-0 shadow-sm border border-slate-100 bg-slate-100">
              <img
                alt={item.title}
                src={item.imageUrl}
                className="w-full h-full object-cover transition-transform duration-300 group-hover/item:scale-105"
              />
            </div>
          )}
        </div>

        {/* Card Footer: Cost / Consensus / Actions */}
        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 mt-2.5 text-[11px] text-slate-500">
          <div className="flex items-center gap-2 flex-wrap">
            {item.costVND ? (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-orange-50 border border-orange-200/80 text-orange-800 text-[11px] font-semibold">
                <DollarSign className="h-3 w-3 text-[#FF6500]" />
                <span>Đã chi: {formatVND(item.costVND)}</span>
              </div>
            ) : (
              <button
                onClick={() => onAddExpense?.(item)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#FF6500] bg-slate-50 hover:bg-orange-50 px-2 py-0.5 rounded-md border border-slate-200/80 transition-colors"
              >
                <span>+ Thêm chi phí</span>
              </button>
            )}

            {item.voteConsensus && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                <Vote className="h-3 w-3 text-emerald-600" />
                {item.voteConsensus}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onEditTime?.(item)}
              className="hover:text-slate-900 transition-colors"
              title="Đổi giờ"
            >
              Đổi giờ
            </button>
            <span className="text-slate-300">•</span>
            <button
              onClick={() => onDelete?.(item.id)}
              className="hover:text-rose-600 transition-colors"
              title="Xóa địa điểm"
            >
              Xóa
            </button>
          </div>
        </div>
      </div>

      {/* Distance text between consecutive places */}
      {item.distanceText && (
        <div className="flex items-center gap-2 py-0.5 text-[11px] font-medium text-slate-400 pl-2">
          <Footprints className="h-3.5 w-3.5 text-slate-400" />
          <span>{item.distanceText}</span>
        </div>
      )}
    </div>
  );
};
