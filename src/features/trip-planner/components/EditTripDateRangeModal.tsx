import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { tripApi } from '@/features/trip/api/tripApi';
import type { TripDateRangePreviewResponse } from '@/features/trip/types/trip.types';
import { extractVoteErrorMessage } from '../api/voteApi';

interface EditTripDateRangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: string;
  initialStartDate?: string;
  initialEndDate?: string;
  currentDaysCount: number;
  onSuccess: () => Promise<void>;
}

interface EditTripDateRangeModalBodyProps {
  onClose: () => void;
  tripId: string;
  initialStartDate?: string;
  initialEndDate?: string;
  currentDaysCount: number;
  onSuccess: () => Promise<void>;
}

function toVnDateInput(iso?: string): string {
  if (!iso) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(new Date());
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(new Date());
  }
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

function toVnMidnightIso(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00+07:00`).toISOString();
}

function formatDdMmYyyy(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function countDaysInclusive(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 0;
  const start = new Date(`${startStr}T00:00:00+07:00`).getTime();
  const end = new Date(`${endStr}T00:00:00+07:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0;
  return Math.round((end - start) / (24 * 60 * 60 * 1000)) + 1;
}

const EditTripDateRangeModalBody: React.FC<EditTripDateRangeModalBodyProps> = ({
  onClose,
  tripId,
  initialStartDate,
  initialEndDate,
  currentDaysCount,
  onSuccess,
}) => {
  const [startDate, setStartDate] = useState(() => toVnDateInput(initialStartDate));
  const [endDate, setEndDate] = useState(() => toVnDateInput(initialEndDate));
  const [preview, setPreview] = useState<TripDateRangePreviewResponse | null>(null);
  const [confirmDeletion, setConfirmDeletion] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState('');

  const selectedDaysCount = useMemo(
    () => countDaysInclusive(startDate, endDate),
    [startDate, endDate]
  );

  const handleStartChange = (value: string) => {
    setStartDate(value);
    setPreview(null);
    setConfirmDeletion(false);
    setError('');
  };

  const handleEndChange = (value: string) => {
    setEndDate(value);
    setPreview(null);
    setConfirmDeletion(false);
    setError('');
  };

  const handlePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      setError('Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc.');
      return;
    }
    if (selectedDaysCount <= 0) {
      setError('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
      return;
    }

    setError('');
    setIsPreviewing(true);
    setPreview(null);
    setConfirmDeletion(false);
    try {
      const res = await tripApi.previewDateRange(tripId, {
        startDate: toVnMidnightIso(startDate),
        endDate: toVnMidnightIso(endDate),
      });
      setPreview(res);
    } catch (err) {
      const parsed = extractVoteErrorMessage(
        err,
        'Không thể xem trước thay đổi khoảng ngày.'
      );
      setError(parsed.message);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleApply = async () => {
    if (!preview || isApplying) return;
    if (preview.requiresDeletionConfirmation && !confirmDeletion) return;

    setError('');
    setIsApplying(true);
    try {
      await tripApi.applyDateRange(tripId, {
        previewToken: preview.previewToken,
      });
      await onSuccess();
      toast.success('Đã cập nhật khoảng ngày chuyến đi!');
      onClose();
    } catch (err) {
      const parsed = extractVoteErrorMessage(
        err,
        'Không thể cập nhật khoảng ngày chuyến đi.'
      );
      setError(parsed.message);
      if (
        parsed.status === 409 ||
        parsed.code === 'PREVIEW_STALE' ||
        parsed.code === 'VERSION_CONFLICT'
      ) {
        setPreview(null);
        setConfirmDeletion(false);
      }
    } finally {
      setIsApplying(false);
    }
  };

  const addedDaysCount =
    selectedDaysCount > currentDaysCount ? selectedDaysCount - currentDaysCount : 0;

  return (
    <form onSubmit={handlePreview} className="space-y-4 pt-2 text-left">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800">
            Ngày bắt đầu <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleStartChange(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800">
            Ngày kết thúc <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleEndChange(e.target.value)}
              min={startDate || undefined}
              required
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500"
            />
          </div>
        </div>
      </div>

      {/* Days count summary */}
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          Hiện tại: <strong className="text-slate-800">{currentDaysCount} ngày</strong>
        </span>
        {selectedDaysCount > 0 && (
          <span>
            Mới: <strong className="text-slate-900">{selectedDaysCount} ngày</strong>
            {selectedDaysCount > currentDaysCount && (
              <span className="text-blue-600 font-semibold ml-1">
                (+{selectedDaysCount - currentDaysCount} ngày)
              </span>
            )}
            {selectedDaysCount < currentDaysCount && (
              <span className="text-rose-600 font-semibold ml-1">
                (-{currentDaysCount - selectedDaysCount} ngày)
              </span>
            )}
          </span>
        )}
      </div>

      {/* Preview Details */}
      {preview && (
        <div className="space-y-3 pt-1">
          {preview.dayMappings.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Ánh xạ lịch trình được giữ lại ({preview.dayMappings.length} ngày)
              </p>
              <div className="max-h-36 overflow-y-auto no-scrollbar rounded-xl border border-slate-200/80 bg-slate-50/70 divide-y divide-slate-100 px-3 py-1">
                {preview.dayMappings.map((m) => (
                  <div
                    key={m.newDayNumber}
                    className="py-1.5 flex items-center justify-between text-xs text-slate-700"
                  >
                    <span className="font-semibold text-slate-800">
                      Ngày {m.newDayNumber}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-600">
                      <span>{formatDdMmYyyy(m.oldDate)}</span>
                      <ArrowRight className="h-3 w-3 text-slate-400" />
                      <strong className="text-slate-900">
                        {formatDdMmYyyy(m.newDate)}
                      </strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {addedDaysCount > 0 && (
            <div className="px-3 py-2 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-700">
              Hệ thống sẽ thêm <strong>{addedDaysCount} ngày trống</strong> vào cuối
              lịch trình.
            </div>
          )}

          {preview.requiresDeletionConfirmation ? (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-rose-800">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">
                    Rút ngắn chuyến đi sẽ xóa vĩnh viễn dữ liệu ngày dư:
                  </p>
                  <ul className="list-disc list-inside text-[11.5px] space-y-0.5 text-rose-700">
                    <li>
                      <strong>{preview.removedDayIds.length}</strong> ngày cuối lịch
                      trình
                    </li>
                    <li>
                      <strong>{preview.removedItemIds.length}</strong> hoạt động
                    </li>
                    <li>
                      <strong>{preview.voteCount}</strong> cuộc bình chọn &{' '}
                      <strong>{preview.commentCount}</strong> bình luận liên quan
                    </li>
                  </ul>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-rose-900 cursor-pointer select-none pt-1 border-t border-rose-200/70">
                <input
                  type="checkbox"
                  checked={confirmDeletion}
                  onChange={(e) => setConfirmDeletion(e.target.checked)}
                  className="rounded border-rose-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                />
                <span>Tôi hiểu và đồng ý xóa dữ liệu các ngày dư trên</span>
              </label>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-700 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Toàn bộ hoạt động, bình chọn và bình luận hiện có sẽ được giữ nguyên.
              </span>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClose}
          disabled={isPreviewing || isApplying}
        >
          Hủy
        </Button>

        {!preview ? (
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isPreviewing}
            className="rounded-xl bg-[#111827] hover:bg-black px-5 font-bold shadow-xs"
          >
            Xem trước thay đổi
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={
              isApplying ||
              (preview.requiresDeletionConfirmation && !confirmDeletion)
            }
            onClick={() => void handleApply()}
            className={`rounded-xl px-5 font-bold shadow-xs ${preview.requiresDeletionConfirmation
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-[#111827] hover:bg-black text-white'
              }`}
          >
            {isApplying && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
            {preview.requiresDeletionConfirmation
              ? 'Xác nhận'
              : 'Áp dụng ngày mới'}
          </Button>
        )}
      </div>
    </form>
  );
};

export const EditTripDateRangeModal: React.FC<EditTripDateRangeModalProps> = ({
  isOpen,
  onClose,
  tripId,
  initialStartDate,
  initialEndDate,
  currentDaysCount,
  onSuccess,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Đổi khoảng ngày chuyến đi"
      description="Các hoạt động sẽ được giữ theo thứ tự ngày; hệ thống sẽ kiểm tra trước nếu có ngày dư bị xóa."
      maxWidth="md"
    >
      {isOpen && (
        <EditTripDateRangeModalBody
          key={`${tripId}-${initialStartDate || ''}-${initialEndDate || ''}`}
          onClose={onClose}
          tripId={tripId}
          initialStartDate={initialStartDate}
          initialEndDate={initialEndDate}
          currentDaysCount={currentDaysCount}
          onSuccess={onSuccess}
        />
      )}
    </Modal>
  );
};
