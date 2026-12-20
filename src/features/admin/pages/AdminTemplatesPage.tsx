import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  EyeOff,
  Globe,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { formatDate, formatVND } from '@/utils/formatters';
import { getAdminErrorMessage } from '../api/adminApi';
import { AdminTemplateFormModal } from '../components/AdminTemplateFormModal';
import {
  useAdminTemplates,
  useDeleteAdminTemplate,
  usePublishAdminTemplate,
  useUnpublishAdminTemplate,
} from '../hooks/useAdmin';
import type { AdminTemplateResponse, AdminTemplateStatus } from '../types/admin.types';

const PAGE_SIZE = 12;

function parseStatusParam(raw: string | null): AdminTemplateStatus | undefined {
  if (raw === 'DRAFT' || raw === 'PUBLISHED') return raw;
  return undefined;
}

function parsePageParam(raw: string | null): number {
  const num = Number(raw);
  return Number.isInteger(num) && num >= 0 ? num : 0;
}

export default function AdminTemplatesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = parseStatusParam(searchParams.get('status'));
  const page = parsePageParam(searchParams.get('page'));
  const searchQuery = searchParams.get('q') ?? '';

  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    templateId: string | null;
  }>({ open: false, templateId: null });
  const [deletingTemplate, setDeletingTemplate] = useState<AdminTemplateResponse | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const templatesQuery = useAdminTemplates({
    status: statusFilter,
    page,
    size: PAGE_SIZE,
  });

  const publishMutation = usePublishAdminTemplate();
  const unpublishMutation = useUnpublishAdminTemplate();
  const deleteMutation = useDeleteAdminTemplate();

  const updateFilter = (nextStatus?: AdminTemplateStatus) => {
    const next = new URLSearchParams();
    if (nextStatus) next.set('status', nextStatus);
    if (searchQuery.trim()) next.set('q', searchQuery.trim());
    setSearchParams(next);
  };

  const updateSearch = (nextQ: string) => {
    const next = new URLSearchParams(searchParams);
    if (nextQ) next.set('q', nextQ);
    else next.delete('q');
    setSearchParams(next);
  };

  const goToPage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 0) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
  };

  const handleTogglePublish = (template: AdminTemplateResponse) => {
    if (togglingId) return;
    setTogglingId(template.id);

    if (template.status === 'PUBLISHED') {
      unpublishMutation.mutate(template.id, {
        onSuccess: () => {
          toast.success(`Đã ẩn mẫu "${template.name}" khỏi thư viện công khai.`);
        },
        onError: (err) => {
          toast.error('Không thể ẩn lịch trình mẫu', {
            description: getAdminErrorMessage(err),
          });
        },
        onSettled: () => setTogglingId(null),
      });
    } else {
      publishMutation.mutate(template.id, {
        onSuccess: () => {
          toast.success(`Đã xuất bản mẫu "${template.name}" lên thư viện công khai.`);
        },
        onError: (err) => {
          toast.error('Không thể xuất bản lịch trình mẫu', {
            description: getAdminErrorMessage(err),
          });
        },
        onSettled: () => setTogglingId(null),
      });
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingTemplate) return;
    deleteMutation.mutate(deletingTemplate.id, {
      onSuccess: () => {
        toast.success(`Đã xóa lịch trình mẫu "${deletingTemplate.name}".`);
        setDeletingTemplate(null);
      },
      onError: (err) => {
        toast.error('Không thể xóa lịch trình mẫu', {
          description: getAdminErrorMessage(err),
        });
      },
    });
  };

  const pageData = templatesQuery.data;
  const templates = pageData?.content ?? [];
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredTemplates = normalizedQuery
    ? templates.filter(
        (t) =>
          t.name?.toLowerCase().includes(normalizedQuery) ||
          t.destination?.toLowerCase().includes(normalizedQuery) ||
          t.tags?.some((tag) => tag.toLowerCase().includes(normalizedQuery))
      )
    : templates;
  const totalPages = pageData?.page.totalPages ?? 0;
  const totalElements = pageData?.page.totalElements ?? 0;

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
            Quản lý lịch trình mẫu
          </h1>
          <p className="text-sm text-ink-secondary">
            Tạo, chỉnh sửa hoạt động theo ngày tương đối và xuất bản lên thư viện công khai.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setFormModalState({ open: true, templateId: null })}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Tạo lịch trình mẫu
        </Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc trạng thái mẫu">
          {(
            [
              { value: undefined, label: 'Tất cả' },
              { value: 'PUBLISHED', label: 'Đã xuất bản' },
              { value: 'DRAFT', label: 'Bản nháp' },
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

        <div className="relative flex-1 min-w-[220px] max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-secondary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => updateSearch(e.target.value)}
            placeholder="Tìm theo tên, điểm đến, thẻ..."
            aria-label="Tìm kiếm lịch trình mẫu"
            className="w-full rounded-xl border border-border-default bg-card pl-9 pr-8 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => updateSearch('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-ink-secondary hover:text-ink-primary cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {templatesQuery.isPending ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-40 rounded-2xl border border-border-subtle bg-card animate-pulse"
            />
          ))}
        </div>
      ) : templatesQuery.isError ? (
        <div className="rounded-2xl border border-error/30 bg-error-bg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-error shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-ink-primary">
                Không thể tải danh sách lịch trình mẫu
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                {getAdminErrorMessage(templatesQuery.error)}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void templatesQuery.refetch()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Thử lại
          </Button>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-card p-10 text-center space-y-2">
          <BookOpen className="h-8 w-8 text-ink-secondary mx-auto" />
          <p className="text-sm font-semibold text-ink-primary">
            {normalizedQuery ? 'Không tìm thấy lịch trình mẫu phù hợp' : 'Chưa có lịch trình mẫu nào'}
          </p>
          <p className="text-xs text-ink-secondary">
            {normalizedQuery
              ? 'Thử xóa hoặc đổi từ khóa tìm kiếm.'
              : 'Bấm “Tạo lịch trình mẫu” để khởi tạo mẫu đầu tiên.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTemplates.map((template) => {
              const isPublished = template.status === 'PUBLISHED';
              const isBusy = togglingId === template.id;

              return (
                <article
                  key={template.id}
                  className="rounded-2xl border border-border-subtle bg-card p-5 flex flex-col gap-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant={isPublished ? 'success' : 'warning'} size="sm">
                          {isPublished ? 'Đã xuất bản' : 'Bản nháp'}
                        </Badge>
                        <span className="text-xs font-semibold text-ink-secondary">
                          {template.destination} · {template.durationDays} ngày
                        </span>
                      </div>
                      <h2 className="text-base font-bold text-ink-primary line-clamp-1">
                        {template.name}
                      </h2>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs text-ink-secondary">Ngân sách</div>
                      <div className="text-sm font-bold text-ink-primary tabular-nums">
                        {formatVND(template.estimatedBudget)}
                      </div>
                    </div>
                  </div>

                  {template.description && (
                    <p className="text-xs text-ink-secondary line-clamp-2">
                      {template.description}
                    </p>
                  )}

                  {template.tags && template.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {template.tags.slice(0, 6).map((tag) => (
                        <Badge key={tag} variant="neutral" size="sm">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-ink-secondary">
                      Cập nhật {template.updatedAt ? formatDate(template.updatedAt) : '—'}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {isPublished && (
                        <Link
                          to={`/templates/${template.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-primary hover:bg-card transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Xem
                        </Link>
                      )}

                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setFormModalState({ open: true, templateId: template.id })
                        }
                        leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      >
                        Sửa
                      </Button>

                      <Button
                        size="sm"
                        variant={isPublished ? 'secondary' : 'primary'}
                        isLoading={isBusy}
                        disabled={Boolean(togglingId)}
                        onClick={() => handleTogglePublish(template)}
                        leftIcon={
                          isPublished ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Globe className="h-3.5 w-3.5" />
                          )
                        }
                      >
                        {isPublished ? 'Ẩn mẫu' : 'Xuất bản'}
                      </Button>

                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeletingTemplate(template)}
                        leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      >
                        Xóa
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-card px-4 py-3 text-xs text-ink-secondary">
            <span>
              Tổng cộng <strong className="text-ink-primary">{totalElements}</strong> lịch trình mẫu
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

      <AdminTemplateFormModal
        isOpen={formModalState.open}
        templateId={formModalState.templateId}
        onClose={() => setFormModalState({ open: false, templateId: null })}
      />

      <Modal
        isOpen={Boolean(deletingTemplate)}
        onClose={() => {
          if (!deleteMutation.isPending) setDeletingTemplate(null);
        }}
        title="Xóa lịch trình mẫu?"
        description={
          deletingTemplate
            ? `Lịch trình mẫu "${deletingTemplate.name}" sẽ bị xóa vĩnh viễn khỏi hệ thống và thư viện công khai (các chuyến đi đã sao chép trước đó không bị ảnh hưởng).`
            : undefined
        }
        maxWidth="sm"
      >
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            variant="secondary"
            disabled={deleteMutation.isPending}
            onClick={() => setDeletingTemplate(null)}
          >
            Hủy
          </Button>
          <Button
            variant="danger"
            isLoading={deleteMutation.isPending}
            onClick={handleConfirmDelete}
          >
            Xóa mẫu
          </Button>
        </div>
      </Modal>
    </section>
  );
}
