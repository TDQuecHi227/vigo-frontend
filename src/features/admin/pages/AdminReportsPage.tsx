import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Flag,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { formatDate } from '@/utils/formatters';
import { getAdminErrorMessage } from '../api/adminApi';
import { useAdminReports, useUpdateAdminReportStatus } from '../hooks/useAdmin';
import type {
  ReportResponse,
  ReportStatus,
  ReportTargetType,
  ReportType,
} from '../types/admin.types';

const PAGE_SIZE = 15;
const MAX_NOTE_LENGTH = 1000;

const STATUS_META: Record<
  ReportStatus,
  { label: string; variant: 'warning' | 'orange' | 'success' | 'neutral' }
> = {
  PENDING: { label: 'Chờ xử lý', variant: 'warning' },
  PROCESSING: { label: 'Đang xử lý', variant: 'orange' },
  RESOLVED: { label: 'Đã giải quyết', variant: 'success' },
  DISMISSED: { label: 'Đã bỏ qua', variant: 'neutral' },
};

const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  USER_REPORT: 'Báo cáo vi phạm',
  DATA_INCIDENT: 'Sự cố dữ liệu',
};

const TARGET_TYPE_LABELS: Record<ReportTargetType, string> = {
  USER: 'Người dùng',
  TRIP: 'Chuyến đi',
  COMMENT: 'Bình luận',
  EXPENSE: 'Khoản chi',
};

function parseStatusParam(raw: string | null): ReportStatus | undefined {
  if (
    raw === 'PENDING' ||
    raw === 'PROCESSING' ||
    raw === 'RESOLVED' ||
    raw === 'DISMISSED'
  ) {
    return raw;
  }
  return undefined;
}

function parsePageParam(raw: string | null): number {
  const num = Number(raw);
  return Number.isInteger(num) && num >= 0 ? num : 0;
}

function ReportModerationModalBody({
  report,
  onClose,
}: {
  report: ReportResponse;
  onClose: () => void;
}) {
  const updateMutation = useUpdateAdminReportStatus();
  const isClosed = report.status === 'RESOLVED' || report.status === 'DISMISSED';

  const [status, setStatus] = useState<ReportStatus>(report.status);
  const [resolutionNote, setResolutionNote] = useState(report.resolutionNote ?? '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isClosed || updateMutation.isPending) return;
    if (resolutionNote.length > MAX_NOTE_LENGTH) {
      setError(`Ghi chú xử lý tối đa ${MAX_NOTE_LENGTH} ký tự.`);
      return;
    }

    setError('');
    updateMutation.mutate(
      {
        reportId: report.id,
        data: {
          status,
          resolutionNote,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            'Đã cập nhật trạng thái báo cáo và gửi thông báo cho người báo cáo.'
          );
          onClose();
        },
        onError: (err) => {
          const msg = getAdminErrorMessage(err, 'Không thể cập nhật trạng thái báo cáo.');
          setError(msg);
          toast.error('Cập nhật báo cáo thất bại', { description: msg });
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-border-subtle bg-surface/60 p-3.5 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant={STATUS_META[report.status].variant} size="sm">
              {STATUS_META[report.status].label}
            </Badge>
            <span className="font-semibold text-ink-primary">
              {REPORT_TYPE_LABELS[report.type]}
            </span>
          </div>
          <span className="text-ink-secondary">
            {report.createdAt ? formatDate(report.createdAt) : '—'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-ink-secondary">
          <div>
            Đối tượng:{' '}
            <strong className="text-ink-primary">
              {TARGET_TYPE_LABELS[report.targetType]}
            </strong>
          </div>
          <div className="font-mono truncate" title={report.targetId}>
            Target ID: {report.targetId}
          </div>
          <div className="font-mono truncate" title={report.reporterId}>
            Reporter ID: {report.reporterId}
          </div>
          {report.handledById && (
            <div className="font-mono truncate" title={report.handledById}>
              Admin ID: {report.handledById}
            </div>
          )}
        </div>

        <div className="pt-1 border-t border-border-subtle">
          <div className="font-semibold text-ink-primary mb-1">Nội dung phản ánh:</div>
          <p className="text-ink-secondary whitespace-pre-wrap break-words">
            {report.description}
          </p>
        </div>
      </div>

      {isClosed && (
        <div className="flex items-start gap-2 rounded-xl border border-border-default bg-surface px-3.5 py-2.5 text-xs text-ink-secondary">
          <Lock className="h-4 w-4 shrink-0 mt-0.5 text-ink-primary" />
          <span>
            Báo cáo đã đóng ({STATUS_META[report.status].label}), không thể đổi sang trạng thái khác.
          </span>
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

      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-ink-primary">Trạng thái xử lý</span>
        <select
          value={status}
          disabled={isClosed || updateMutation.isPending}
          onChange={(e) => setStatus(e.target.value as ReportStatus)}
          className="w-full rounded-xl border border-border-default bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
        >
          <option value="PENDING">Chờ xử lý (PENDING)</option>
          <option value="PROCESSING">Đang xử lý (PROCESSING)</option>
          <option value="RESOLVED">Đã giải quyết (RESOLVED)</option>
          <option value="DISMISSED">Đã bỏ qua (DISMISSED)</option>
        </select>
      </label>

      <label className="block space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink-primary">Ghi chú xử lý</span>
          <span
            className={`text-[11px] tabular-nums ${
              resolutionNote.length > MAX_NOTE_LENGTH
                ? 'text-error font-semibold'
                : 'text-ink-secondary'
            }`}
          >
            {resolutionNote.length}/{MAX_NOTE_LENGTH}
          </span>
        </div>
        <textarea
          rows={3}
          disabled={isClosed || updateMutation.isPending}
          value={resolutionNote}
          onChange={(e) => setResolutionNote(e.target.value)}
          placeholder="Nhập kết quả kiểm tra hoặc lý do xử lý..."
          className="w-full rounded-xl border border-border-default bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
        />
      </label>

      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border-subtle">
        <Button
          type="button"
          variant="secondary"
          disabled={updateMutation.isPending}
          onClick={onClose}
        >
          Đóng
        </Button>
        {!isClosed && (
          <Button
            type="submit"
            variant="primary"
            isLoading={updateMutation.isPending}
          >
            Lưu xử lý
          </Button>
        )}
      </div>
    </form>
  );
}

export default function AdminReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = parseStatusParam(searchParams.get('status'));
  const page = parsePageParam(searchParams.get('page'));

  const [selectedReport, setSelectedReport] = useState<ReportResponse | null>(null);

  const reportsQuery = useAdminReports({
    status: statusFilter,
    page,
    size: PAGE_SIZE,
  });

  const updateFilter = (nextStatus?: ReportStatus) => {
    const next = new URLSearchParams();
    if (nextStatus) next.set('status', nextStatus);
    setSearchParams(next);
  };

  const goToPage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 0) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
  };

  const pageData = reportsQuery.data;
  const reports = pageData?.content ?? [];
  const totalPages = pageData?.page.totalPages ?? 0;
  const totalElements = pageData?.page.totalElements ?? 0;

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
            Xử lý báo cáo vi phạm
          </h1>
          <p className="text-sm text-ink-secondary">
            Theo dõi phản ánh từ người dùng, cập nhật trạng thái xử lý và gửi thông báo kết quả.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc trạng thái báo cáo">
          {(
            [
              { value: undefined, label: 'Tất cả' },
              { value: 'PENDING', label: 'Chờ xử lý' },
              { value: 'PROCESSING', label: 'Đang xử lý' },
              { value: 'RESOLVED', label: 'Đã giải quyết' },
              { value: 'DISMISSED', label: 'Đã bỏ qua' },
            ] as const
          ).map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.label}
                type="button"
                onClick={() => updateFilter(option.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-white border-primary shadow-2xs'
                    : 'bg-card text-ink-secondary border-border-subtle hover:border-border-default hover:text-ink-primary'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </header>

      {reportsQuery.isPending ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-24 rounded-2xl border border-border-subtle bg-card animate-pulse"
            />
          ))}
        </div>
      ) : reportsQuery.isError ? (
        <div className="rounded-2xl border border-error/30 bg-error-bg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-error shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-ink-primary">
                Không thể tải danh sách báo cáo
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                {getAdminErrorMessage(reportsQuery.error)}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void reportsQuery.refetch()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Thử lại
          </Button>
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-card p-10 text-center space-y-2">
          <Flag className="h-8 w-8 text-ink-secondary mx-auto" />
          <p className="text-sm font-semibold text-ink-primary">
            Không có báo cáo nào phù hợp
          </p>
          <p className="text-xs text-ink-secondary">
            Thử đổi bộ lọc trạng thái để xem các báo cáo khác.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {reports.map((report) => {
              const statusMeta = STATUS_META[report.status];
              const isClosed =
                report.status === 'RESOLVED' || report.status === 'DISMISSED';

              return (
                <article
                  key={report.id}
                  className="rounded-2xl border border-border-subtle bg-card p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 shadow-2xs"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusMeta.variant} size="sm">
                        {statusMeta.label}
                      </Badge>
                      <Badge variant="neutral" size="sm">
                        {REPORT_TYPE_LABELS[report.type]}
                      </Badge>
                      <span className="text-xs font-semibold text-ink-primary">
                        {TARGET_TYPE_LABELS[report.targetType]}
                      </span>
                      <span className="text-xs font-mono text-ink-secondary">
                        #{report.targetId}
                      </span>
                      {report.targetType === 'TRIP' && (
                        <Link
                          to={`/trips/${report.targetId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          Mở chuyến đi
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                      {report.targetType === 'USER' && (
                        <Link
                          to={`/admin/users?q=${encodeURIComponent(report.targetId)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          Xem tài khoản
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </div>

                    <p className="text-sm text-ink-primary whitespace-pre-wrap break-words">
                      {report.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                      <span>
                        Người gửi:{' '}
                        <Link
                          to={`/admin/users?q=${encodeURIComponent(report.reporterId)}`}
                          className="font-mono text-ink-primary hover:text-primary hover:underline"
                        >
                          {report.reporterId}
                        </Link>
                      </span>
                      <span>
                        Ngày gửi: {report.createdAt ? formatDate(report.createdAt) : '—'}
                      </span>
                      {report.resolvedAt && (
                        <span>Đóng lúc: {formatDate(report.resolvedAt)}</span>
                      )}
                    </div>

                    {report.resolutionNote && (
                      <div className="rounded-xl bg-surface/70 border border-border-subtle px-3 py-2 text-xs text-ink-secondary">
                        <strong className="text-ink-primary">Ghi chú xử lý: </strong>
                        {report.resolutionNote}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0">
                    <Button
                      size="sm"
                      variant={isClosed ? 'secondary' : 'primary'}
                      onClick={() => setSelectedReport(report)}
                    >
                      {isClosed ? 'Xem chi tiết' : 'Xử lý báo cáo'}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-card px-4 py-3 text-xs text-ink-secondary">
            <span>
              Tổng cộng <strong className="text-ink-primary">{totalElements}</strong> báo cáo
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 0}
                onClick={() => goToPage(page - 1)}
                leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
              >
                Trang trước
              </Button>
              <span className="px-2 font-semibold text-ink-primary tabular-nums">
                Trang {totalPages > 0 ? page + 1 : 1} / {Math.max(1, totalPages)}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={page + 1 >= totalPages}
                onClick={() => goToPage(page + 1)}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Trang sau
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={
          selectedReport &&
          (selectedReport.status === 'RESOLVED' || selectedReport.status === 'DISMISSED')
            ? 'Chi tiết báo cáo đã đóng'
            : 'Xử lý báo cáo vi phạm'
        }
        maxWidth="lg"
      >
        {selectedReport && (
          <ReportModerationModalBody
            key={`${selectedReport.id}-${selectedReport.status}`}
            report={selectedReport}
            onClose={() => setSelectedReport(null)}
          />
        )}
      </Modal>
    </section>
  );
}
