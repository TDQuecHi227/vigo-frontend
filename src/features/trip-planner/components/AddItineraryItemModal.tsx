import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { MapPin } from 'lucide-react';
import type { CreateItineraryItemRequest } from '../types/planner.types';
import {
  GEOAPIFY_CATEGORY_GROUPS,
  getCategoryById,
} from '../constants/geoapifyCategories';

interface AddItineraryItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateItineraryItemRequest, category?: string) => void;
  dayLabel?: string;
  defaultTime?: { start: string; end: string };
  initialTitle?: string;
  isLoading?: boolean;
}

export const AddItineraryItemModal: React.FC<AddItineraryItemModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  dayLabel,
  defaultTime = { start: '09:00', end: '11:00' },
  initialTitle = '',
  isLoading = false,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [category, setCategory] = useState('');
  const [startTime, setStartTime] = useState(defaultTime.start);
  const [endTime, setEndTime] = useState(defaultTime.end);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng nhập tên địa điểm hoặc hoạt động');
      return;
    }
    if (!startTime || !endTime) {
      setError('Vui lòng chọn khung giờ hợp lệ');
      return;
    }
    setError('');

    const catItem = category ? getCategoryById(category) : undefined;
    const catLabel = catItem ? catItem.name : category;
    const finalNote = note.trim()
      ? catLabel
        ? `${note.trim()} • Danh mục: ${catLabel}`
        : note.trim()
      : catLabel
      ? `Danh mục: ${catLabel}`
      : '';

    onSubmit(
      {
        title: title.trim(),
        startTime,
        endTime,
        note: finalNote,
      },
      category || undefined
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Thêm Hoạt Động Vào ${dayLabel || 'Lịch Trình'}`}
      description="Điền thông tin địa điểm và mốc thời gian để đồng bộ với cả nhóm."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-left">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <Input
          label="Tên địa điểm / Hoạt động"
          placeholder="Ví dụ: Bún Chả Cá Bà Lữ, Cà phê view biển..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          leadingIcon={<MapPin className="h-4 w-4 text-slate-400" />}
          autoFocus
          required
        />

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Danh mục hoạt động (Tùy chọn)
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
          >
            <option value="">-- Tất cả danh mục / Không giới hạn --</option>
            {GEOAPIFY_CATEGORY_GROUPS.map((group) => (
              <optgroup key={group.id} label={group.title}>
                {group.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <p className="text-[11px] text-slate-400">
            Chọn danh mục giúp hệ thống tự động lọc các địa điểm phù hợp khi tìm kiếm.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Giờ bắt đầu
            </label>
            <div className="relative">
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Giờ kết thúc
            </label>
            <div className="relative">
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Ghi chú / Địa chỉ
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Mô tả món ăn đặc trưng, vé vào cổng, lưu ý check-in..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isLoading}
            className="rounded-full px-5 font-bold shadow-sm"
          >
            Lưu vào lịch trình
          </Button>
        </div>
      </form>
    </Modal>
  );
};
