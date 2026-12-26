import React, { useState } from 'react';
import { MapPin, Moon } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { TimeSelectPopover } from '@/components/ui/TimeSelectPopover';
import type {
  ItineraryItemResponse,
  UpdateItineraryItemRequest,
} from '../types/planner.types';
import {
  ACTIVITY_CATEGORIES,
  getCategoryById,
  resolveActivityCategoryId,
} from '../constants/activityCategories';

function splitNoteAndCategory(
  rawNote?: string,
  existingCategory?: string
): { cleanNote: string; categoryId: string } {
  const note = (rawNote || '').trim();
  let detectedCategory = existingCategory || '';

  if (detectedCategory) {
    const matched = ACTIVITY_CATEGORIES.find(
      (c) =>
        c.id.toLowerCase() === detectedCategory.toLowerCase() ||
        c.name.toLowerCase() === detectedCategory.toLowerCase()
    );
    detectedCategory = matched ? matched.id : '';
  }

  let cleanNote = note;
  const match = note.match(/(?:\s*•\s*)?Danh mục:\s*([^\n\r•]+)/i);
  if (match) {
    if (!detectedCategory) {
      const raw = match[1].trim();
      const matched = ACTIVITY_CATEGORIES.find(
        (c) =>
          c.id.toLowerCase() === raw.toLowerCase() ||
          c.name.toLowerCase() === raw.toLowerCase()
      );
      if (matched) {
        detectedCategory = matched.id;
      }
    }
    cleanNote = note
      .replace(/(?:\s*•\s*)?Danh mục:\s*[^\n\r•]+/i, '')
      .replace(/^\s*•\s*|\s*•\s*$/g, '')
      .trim();
  }

  return { cleanNote, categoryId: detectedCategory };
}

interface EditItineraryItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: ItineraryItemResponse | null;
  dayLabel?: string;
  isLastDay?: boolean;
  onSubmit: (
    itemId: string,
    data: UpdateItineraryItemRequest,
    category?: string
  ) => Promise<void>;
}

interface EditItineraryItemModalBodyProps {
  onClose: () => void;
  item: ItineraryItemResponse;
  dayLabel?: string;
  isLastDay?: boolean;
  onSubmit: (
    itemId: string,
    data: UpdateItineraryItemRequest,
    category?: string
  ) => Promise<void>;
}

function addNinetyMinutes(startHhMm: string): string {
  const [hStr, mStr] = startHhMm.split(':');
  const total = (Number(hStr) || 8) * 60 + (Number(mStr) || 0) + 90;
  if (total >= 24 * 60) return '23:30';
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

const EditItineraryItemModalBody: React.FC<EditItineraryItemModalBodyProps> = ({
  onClose,
  item,
  dayLabel,
  isLastDay = false,
  onSubmit,
}) => {
  const initialParsed = splitNoteAndCategory(item.note, item.category);

  const [title, setTitle] = useState(item.title || '');
  const [category, setCategory] = useState(initialParsed.categoryId);
  const [startTime, setStartTime] = useState(item.startTime || '');
  const [endTime, setEndTime] = useState(item.endTime || '');
  const [triedSaveWithoutStart, setTriedSaveWithoutStart] = useState(false);
  const [note, setNote] = useState(initialParsed.cleanNote);
  const [flexible, setFlexible] = useState(Boolean(item.flexible));
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOvernight = Boolean(startTime && endTime && endTime < startTime);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startTime) {
      setTriedSaveWithoutStart(true);
      return;
    }
    const resolvedEndTime = endTime || addNinetyMinutes(startTime);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Vui lòng nhập tên hoạt động.');
      return;
    }
    if (trimmedTitle.length > 200) {
      setError('Tên hoạt động tối đa 200 ký tự.');
      return;
    }
    if (startTime === resolvedEndTime) {
      setError('Giờ bắt đầu và giờ kết thúc không được trùng nhau.');
      return;
    }
    if (resolvedEndTime < startTime && isLastDay) {
      setError('Hoạt động ở ngày cuối chuyến đi không được kéo dài qua nửa đêm.');
      return;
    }

    const catItem = category ? getCategoryById(category) : undefined;
    const catLabel = catItem ? catItem.name : category;
    const trimmedNote = note.trim();
    const finalNote = trimmedNote
      ? catLabel
        ? `${trimmedNote} • Danh mục: ${catLabel}`
        : trimmedNote
      : catLabel
        ? `Danh mục: ${catLabel}`
        : '';

    if (finalNote.length > 2000) {
      setError('Ghi chú tối đa 2000 ký tự.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await onSubmit(
        item.id,
        {
          expectedVersion: item.version ?? 1,
          title: trimmedTitle,
          startTime,
          endTime: resolvedEndTime,
          note: finalNote,
          flexible,
          category: resolveActivityCategoryId(category),
        },
        category || undefined
      );
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật hoạt động. Vui lòng kiểm tra lại.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-left">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      <Input
        label="Tên hoạt động"
        placeholder="Ví dụ: Ăn sáng, Tham quan Kỳ Co..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        leadingIcon={<MapPin className="h-4 w-4 text-slate-400" />}
        maxLength={200}
        autoFocus
        required
      />

      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-800">
          Khung giờ hoạt động <span className="text-red-500">*</span>
        </label>
        <TimeSelectPopover
          mode="popover"
          startTime={startTime}
          endTime={endTime}
          onChangeStart={(val) => {
            setStartTime(val);
            if (val) setTriedSaveWithoutStart(false);
          }}
          onChangeEnd={setEndTime}
          forceShowStartError={triedSaveWithoutStart}
        />
      </div>

      {isOvernight && (
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[11.5px] font-medium border ${isLastDay
            ? 'bg-rose-50 border-rose-200 text-rose-700'
            : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
        >
          <Moon className="h-3.5 w-3.5 shrink-0" />
          <span>
            {isLastDay
              ? 'Ngày cuối chuyến đi không hỗ trợ hoạt động kéo dài qua nửa đêm.'
              : 'Hoạt động qua đêm: sẽ kết thúc vào ngày hôm sau.'}
          </span>
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-700">
          Danh mục hoạt động (Tùy chọn)
        </label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500 cursor-pointer"
        >
          <option value="">-- Tất cả danh mục / Không giới hạn --</option>
          {ACTIVITY_CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">
          Ghi chú
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={1900}
          placeholder="Ghi chú thêm về hoạt động, lưu ý check-in, vé vào cổng..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500 resize-none"
        />
      </div>

      <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer hover:border-slate-300 transition-colors">
        <input
          type="checkbox"
          checked={flexible}
          onChange={(e) => setFlexible(e.target.checked)}
          className="mt-0.5 accent-slate-900"
        />
        <div className="space-y-0.5">
          <div className="text-xs font-bold text-slate-800">
            Linh hoạt / Cho phép trùng giờ
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">
            Phù hợp cho lưu trú khách sạn, thuê xe hoặc nhóm tách đôi hoạt động song song.
          </p>
        </div>
      </label>

      {dayLabel && (
        <p className="text-[11px] text-slate-400">
          Thuộc lịch trình: <strong className="text-slate-600">{dayLabel}</strong>
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
        <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
          Hủy
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          isLoading={isSubmitting}
          className="rounded-xl bg-[#111827] hover:bg-black px-5 font-bold shadow-sm"
        >
          Lưu
        </Button>
      </div>
    </form>
  );
};

export const EditItineraryItemModal: React.FC<EditItineraryItemModalProps> = ({
  isOpen,
  onClose,
  item,
  dayLabel,
  isLastDay = false,
  onSubmit,
}) => {
  return (
    <Modal
      isOpen={isOpen && Boolean(item)}
      onClose={onClose}
      title="Chỉnh sửa hoạt động"
      description="Cập nhật tên, khung giờ hoặc ghi chú của hoạt động trong lịch trình."
      maxWidth="md"
    >
      {isOpen && item && (
        <EditItineraryItemModalBody
          key={`${item.id}-${item.version ?? 1}`}
          onClose={onClose}
          item={item}
          dayLabel={dayLabel}
          isLastDay={isLastDay}
          onSubmit={onSubmit}
        />
      )}
    </Modal>
  );
};
