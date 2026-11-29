import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { DollarSign } from 'lucide-react';
import type { ItineraryItemResponse } from '../types/planner.types';

interface EditCostModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: ItineraryItemResponse | null;
  onSaveCost: (itemId: string, newCostVND: number | undefined) => void;
}

interface EditCostModalBodyProps {
  onClose: () => void;
  item: ItineraryItemResponse | null;
  onSaveCost: (itemId: string, newCostVND: number | undefined) => void;
}

const EditCostModalBody: React.FC<EditCostModalBodyProps> = ({
  onClose,
  item,
  onSaveCost,
}) => {
  const [costInput, setCostInput] = useState(item?.costVND ? item.costVND.toString() : '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;

    const num = costInput.trim() ? parseInt(costInput.replace(/\D/g, ''), 10) : undefined;
    onSaveCost(item.id, num);
    onClose();
  };

  const formattedDisplay = () => {
    if (!costInput.trim()) return '0đ';
    const num = parseInt(costInput.replace(/\D/g, ''), 10);
    if (isNaN(num)) return '0đ';
    return new Intl.NumberFormat('vi-VN').format(num) + 'đ';
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-1">
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-700">Số tiền (VNĐ)</label>
        <div className="relative">
          <DollarSign className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <Input
            type="text"
            inputMode="numeric"
            placeholder="VD: 140000"
            value={costInput}
            onChange={(e) => setCostInput(e.target.value)}
            className="pl-9 font-semibold text-slate-900"
            autoFocus
          />
        </div>
        <p className="text-[11px] text-slate-500">
          Hiển thị:{' '}
          <span className="font-bold text-blue-600">{formattedDisplay()}</span>
        </p>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        {item?.costVND ? (
          <button
            type="button"
            onClick={() => {
              onSaveCost(item.id, undefined);
              onClose();
            }}
            className="text-xs text-red-500 hover:text-red-700 font-medium cursor-pointer"
          >
            Xóa chi phí
          </button>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" onClick={onClose} size="sm">
            Hủy
          </Button>
          <Button
            type="submit"
            className="bg-[#FF6500] hover:bg-[#E55A00] text-white"
            size="sm"
          >
            Lưu chi phí
          </Button>
        </div>
      </div>
    </form>
  );
};

export const EditCostModal: React.FC<EditCostModalProps> = ({
  isOpen,
  onClose,
  item,
  onSaveCost,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Chi phí hoạt động"
      description={item ? `Cập nhật chi phí dự kiến cho "${item.title}"` : 'Cập nhật chi phí'}
      maxWidth="sm"
    >
      {isOpen && (
        <EditCostModalBody
          key={item?.id || 'empty'}
          onClose={onClose}
          item={item}
          onSaveCost={onSaveCost}
        />
      )}
    </Modal>
  );
};
