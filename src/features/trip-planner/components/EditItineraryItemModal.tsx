import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin, Moon } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type {
  ItineraryItemResponse,
  UpdateItineraryItemRequest,
} from '../types/planner.types';
import {
  ACTIVITY_CATEGORIES,
  getCategoryById,
  resolveActivityCategoryId,
} from '../constants/activityCategories';

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const QUICK_MINUTES = ['00', '15', '30', '45'];

function parseTimeParts(val?: string): { hour: string; minute: string } {
  if (!val || !/^\d{2}:\d{2}$/.test(val)) return { hour: '08', minute: '00' };
  const [h, m] = val.split(':');
  const hourNum = Math.min(23, Math.max(0, Number(h) || 0));
  const minNum = Math.min(59, Math.max(0, Number(m) || 0));
  return {
    hour: String(hourNum).padStart(2, '0'),
    minute: String(minNum).padStart(2, '0'),
  };
}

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

const EditItineraryItemModalBody: React.FC<EditItineraryItemModalBodyProps> = ({
  onClose,
  item,
  dayLabel,
  isLastDay = false,
  onSubmit,
}) => {
  const initialParsed = splitNoteAndCategory(item.note, item.category);
  const initialStart = parseTimeParts(item.startTime || '08:00');
  const initialEnd = parseTimeParts(item.endTime || '09:30');

  const [title, setTitle] = useState(item.title || '');
  const [category, setCategory] = useState(initialParsed.categoryId);
  const [startTime, setStartTime] = useState(
    `${initialStart.hour}:${initialStart.minute}`
  );
  const [endTime, setEndTime] = useState(
    `${initialEnd.hour}:${initialEnd.minute}`
  );
  const [note, setNote] = useState(initialParsed.cleanNote);
  const [flexible, setFlexible] = useState(Boolean(item.flexible));
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [openDropdown, setOpenDropdown] = useState<'start' | 'end' | null>(null);
  const startDropdownRef = useRef<HTMLDivElement>(null);
  const endDropdownRef = useRef<HTMLDivElement>(null);
  const startHourListRef = useRef<HTMLDivElement>(null);
  const startMinuteListRef = useRef<HTMLDivElement>(null);
  const endHourListRef = useRef<HTMLDivElement>(null);
  const endMinuteListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        openDropdown === 'start' &&
        startDropdownRef.current &&
        !startDropdownRef.current.contains(e.target as Node)
      ) {
        setOpenDropdown(null);
      }
      if (
        openDropdown === 'end' &&
        endDropdownRef.current &&
        !endDropdownRef.current.contains(e.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };
    if (openDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openDropdown]);

  useEffect(() => {
    if (openDropdown === 'start') {
      requestAnimationFrame(() => {
        startHourListRef.current
          ?.querySelector('[data-selected="true"]')
          ?.scrollIntoView({ block: 'center' });
        startMinuteListRef.current
          ?.querySelector('[data-selected="true"]')
          ?.scrollIntoView({ block: 'center' });
      });
    } else if (openDropdown === 'end') {
      requestAnimationFrame(() => {
        endHourListRef.current
          ?.querySelector('[data-selected="true"]')
          ?.scrollIntoView({ block: 'center' });
        endMinuteListRef.current
          ?.querySelector('[data-selected="true"]')
          ?.scrollIntoView({ block: 'center' });
      });
    }
  }, [openDropdown]);

  const startParts = parseTimeParts(startTime);
  const endParts = parseTimeParts(endTime);
  const isOvernight = endTime < startTime;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Vui lòng nhập tên hoạt động.');
      return;
    }
    if (trimmedTitle.length > 200) {
      setError('Tên hoạt động tối đa 200 ký tự.');
      return;
    }
    if (startTime === endTime) {
      setError('Giờ bắt đầu và giờ kết thúc không được trùng nhau.');
      return;
    }
    if (isOvernight && isLastDay) {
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
          endTime,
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

  const renderTimeSelector = (
    kind: 'start' | 'end',
    label: string,
    value: string,
    parts: { hour: string; minute: string },
    containerRef: React.RefObject<HTMLDivElement | null>,
    hourRef: React.RefObject<HTMLDivElement | null>,
    minuteRef: React.RefObject<HTMLDivElement | null>,
    onChangeTime: (next: string) => void
  ) => {
    const isOpen = openDropdown === kind;
    return (
      <div className="space-y-1.5 relative" ref={containerRef}>
        <label className="block text-xs font-bold text-slate-800">
          {label} <span className="text-red-500">*</span>
        </label>
        <button
          type="button"
          onClick={() => setOpenDropdown(isOpen ? null : kind)}
          className={`w-full flex items-center justify-between text-sm font-bold text-slate-800 pl-3.5 pr-2.5 py-2.5 rounded-xl border bg-white transition-colors cursor-pointer select-none ${isOpen
            ? 'border-slate-500 ring-2 ring-slate-400/20'
            : 'border-slate-200 hover:border-slate-300'
            }`}
          title="Chọn giờ & phút"
        >
          <span>{value}</span>
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''
              }`}
          />
        </button>

        {isOpen && (
          <div
            onMouseDown={(e) => e.preventDefault()}
            className={`absolute ${kind === 'start' ? 'left-0' : 'right-0'
              } top-full mt-1.5 z-50 bg-white border border-slate-200/90 rounded-2xl shadow-xl p-2.5 w-[220px] animate-in fade-in duration-100`}
          >
            {/* Quick minutes */}
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Chọn nhanh
              </span>
              <div className="flex gap-1">
                {QUICK_MINUTES.map((qm) => (
                  <button
                    key={qm}
                    type="button"
                    onClick={() => onChangeTime(`${parts.hour}:${qm}`)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${parts.minute === qm
                      ? 'bg-slate-700 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    :{qm}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 pb-1 mb-1 text-[11px] font-bold text-slate-400 text-center uppercase tracking-wider">
              <div>Giờ</div>
              <div>Phút</div>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <div
                ref={hourRef}
                className="max-h-44 overflow-y-auto no-scrollbar space-y-0.5 pr-0.5"
              >
                {HOURS_24.map((h) => {
                  const isSelected = parts.hour === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      data-selected={isSelected}
                      onClick={() => onChangeTime(`${h}:${parts.minute}`)}
                      className={`w-full text-center py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${isSelected
                        ? 'bg-slate-700 text-white font-bold'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>

              <div
                ref={minuteRef}
                className="max-h-44 overflow-y-auto no-scrollbar space-y-0.5 pr-0.5 border-l border-slate-100 pl-1"
              >
                {MINUTES_60.map((m) => {
                  const isSelected = parts.minute === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      data-selected={isSelected}
                      onClick={() => onChangeTime(`${parts.hour}:${m}`)}
                      className={`w-full text-center py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${isSelected
                        ? 'bg-slate-700 text-white font-bold'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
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

      <div className="grid grid-cols-2 gap-3.5">
        {renderTimeSelector(
          'start',
          'Giờ bắt đầu',
          startTime,
          startParts,
          startDropdownRef,
          startHourListRef,
          startMinuteListRef,
          setStartTime
        )}
        {renderTimeSelector(
          'end',
          'Giờ kết thúc',
          endTime,
          endParts,
          endDropdownRef,
          endHourListRef,
          endMinuteListRef,
          setEndTime
        )}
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
