import { useState } from 'react';
import { Flag, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { ReportTargetType, ReportType } from '@/features/admin/types/admin.types';
import { getReportErrorMessage, reportApi } from '../api/reportApi';

export interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel?: string;
}

const TARGET_LABELS: Record<ReportTargetType, string> = {
  USER: 'Người dùng',
  TRIP: 'Chuyến đi',
  COMMENT: 'Bình luận',
  EXPENSE: 'Khoản chi',
};

const MAX_DESCRIPTION_LENGTH = 2000;

function ReportModalBody({
  targetType,
  targetId,
  targetLabel,
  onClose,
}: Omit<ReportModalProps, 'isOpen'>) {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [type, setType] = useState<ReportType>('USER_REPORT');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isSelfReport = targetType === 'USER' && Boolean(currentUserId) && targetId === currentUserId;
  const trimmedLength = description.trim().length;
  const isTooLong = description.length > MAX_DESCRIPTION_LENGTH;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (isSelfReport) {
      setError('Bạn không thể tự báo cáo tài khoản của chính mình.');
      return;
    }
    if (trimmedLength === 0) {
      setError('Vui lòng nhập mô tả chi tiết lý do báo cáo.');
      return;
    }
    if (isTooLong) {
      setError(`Mô tả không được vượt quá ${MAX_DESCRIPTION_LENGTH} ký tự.`);
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await reportApi.createReport({
        type,
        targetType,
        targetId,
        description,
      });
      toast.success('Đã gửi báo cáo vi phạm', {
        description: 'Cảm ơn bạn đã phản ánh. Quản trị viên sẽ xem xét trong thời gian sớm nhất.',
      });
      onClose();
    } catch (err) {
      const message = getReportErrorMessage(err);
      setError(message);
      toast.error('Không thể gửi báo cáo', { description: message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div className="rounded-xl border border-border-subtle bg-surface/60 px-3.5 py-2.5 text-xs">
        <span className="text-ink-secondary">Đối tượng báo cáo: </span>
        <strong className="text-ink-primary">{TARGET_LABELS[targetType]}</strong>
        {targetLabel && (
          <span className="text-ink-secondary"> · &ldquo;{targetLabel}&rdquo;</span>
        )}
      </div>

      {isSelfReport && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-bg px-3.5 py-2.5 text-xs text-ink-primary"
        >
          <ShieldAlert className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <span>Bạn không thể tự báo cáo tài khoản của chính mình.</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-error/30 bg-error-bg px-3.5 py-2.5 text-xs font-medium text-error"
        >
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <span className="text-xs font-bold text-ink-primary">Loại phản ánh</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(
            [
              {
                value: 'USER_REPORT',
                title: 'Báo cáo vi phạm',
                desc: 'Nội dung phản cảm, quấy rối, spam hoặc lạm dụng.',
              },
              {
                value: 'DATA_INCIDENT',
                title: 'Sự cố dữ liệu',
                desc: 'Sai lệch số liệu, lỗi hiển thị hoặc dữ liệu bất thường.',
              },
            ] as const
          ).map((option) => (
            <label
              key={option.value}
              className={`rounded-xl border p-3 cursor-pointer transition-colors ${
                type === option.value
                  ? 'border-primary bg-primary-soft/25'
                  : 'border-border-subtle bg-card hover:border-border-default'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-ink-primary">{option.title}</span>
                <input
                  type="radio"
                  name="reportType"
                  value={option.value}
                  checked={type === option.value}
                  onChange={() => setType(option.value)}
                  className="accent-primary"
                />
              </div>
              <p className="mt-1 text-[11px] text-ink-secondary">{option.desc}</p>
            </label>
          ))}
        </div>
      </div>

      <label className="block space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink-primary">Mô tả chi tiết *</span>
          <span
            className={`text-[11px] tabular-nums ${
              isTooLong ? 'text-error font-semibold' : 'text-ink-secondary'
            }`}
          >
            {description.length}/{MAX_DESCRIPTION_LENGTH}
          </span>
        </div>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (error) setError('');
          }}
          placeholder="Mô tả rõ vấn đề hoặc vi phạm bạn gặp phải..."
          className="w-full rounded-xl border border-border-default bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </label>

      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border-subtle">
        <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
          Hủy
        </Button>
        <Button
          type="submit"
          variant="danger"
          isLoading={isSubmitting}
          disabled={isSelfReport || isSubmitting}
          leftIcon={<Flag className="h-3.5 w-3.5" />}
        >
          Gửi báo cáo
        </Button>
      </div>
    </form>
  );
}

export function ReportModal({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetLabel,
}: ReportModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Báo cáo vi phạm"
      description="Phản ánh của bạn sẽ được gửi tới quản trị viên ViGo để xem xét."
      maxWidth="md"
    >
      {isOpen && (
        <ReportModalBody
          key={`${targetType}-${targetId}`}
          targetType={targetType}
          targetId={targetId}
          targetLabel={targetLabel}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
