import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { VndInput } from '@/components/ui/VndInput';
import { extractAdminFieldErrors, getAdminErrorMessage } from '../api/adminApi';
import { TemplateActivityPlacePicker } from './TemplateActivityPlacePicker';
import {
  useAdminTemplateDetail,
  useCreateAdminTemplate,
  useUpdateAdminTemplate,
} from '../hooks/useAdmin';
import type {
  AdminTemplateResponse,
  SaveItineraryTemplateRequest,
  TemplateActivityPayload,
  TemplateDayPayload,
} from '../types/admin.types';

interface AdminTemplateFormModalProps {
  isOpen: boolean;
  templateId: string | null;
  onClose: () => void;
}

const TIME_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

function createDefaultActivity(order: number): TemplateActivityPayload {
  return {
    title: '',
    order,
    startTime: '09:00',
    endTime: '10:30',
    note: '',
    placeId: '',
  };
}

function createInitialDays(durationDays: number, existing?: TemplateDayPayload[]): TemplateDayPayload[] {
  const byDay = new Map<number, TemplateActivityPayload[]>();
  (existing ?? []).forEach((day) => {
    byDay.set(
      day.dayNumber,
      [...(day.activities ?? [])]
        .sort((a, b) => a.order - b.order)
        .map((act, idx) => ({
          title: act.title ?? '',
          order: idx + 1,
          startTime: act.startTime ?? '09:00',
          endTime: act.endTime ?? '10:30',
          note: act.note ?? '',
          placeId: act.placeId ?? '',
        }))
    );
  });

  return Array.from({ length: durationDays }, (_, idx) => {
    const dayNumber = idx + 1;
    return {
      dayNumber,
      activities: byDay.get(dayNumber) ?? [],
    };
  });
}

function AdminTemplateFormBody({
  initialTemplate,
  onClose,
}: {
  initialTemplate: AdminTemplateResponse | null;
  onClose: () => void;
}) {
  const isEdit = Boolean(initialTemplate);
  const createMutation = useCreateAdminTemplate();
  const updateMutation = useUpdateAdminTemplate();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const [name, setName] = useState(initialTemplate?.name ?? '');
  const [destination, setDestination] = useState(initialTemplate?.destination ?? '');
  const [durationDays, setDurationDays] = useState(
    initialTemplate ? String(initialTemplate.durationDays) : '2'
  );
  const [estimatedBudget, setEstimatedBudget] = useState(
    initialTemplate ? String(initialTemplate.estimatedBudget ?? 0) : '2000000'
  );
  const [description, setDescription] = useState(initialTemplate?.description ?? '');
  const [tags, setTags] = useState<string[]>(initialTemplate?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [days, setDays] = useState<TemplateDayPayload[]>(() =>
    createInitialDays(initialTemplate?.durationDays ?? 2, initialTemplate?.days)
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  const handleDurationChange = (raw: string) => {
    setDurationDays(raw);
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 60) {
      setDays((prev) => createInitialDays(parsed, prev));
    }
  };

  const addTag = () => {
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    if (trimmed.length > 40) {
      setFieldErrors((prev) => ({ ...prev, tags: 'Mỗi thẻ tối đa 40 ký tự.' }));
      return;
    }
    if (tags.length >= 20) {
      setFieldErrors((prev) => ({ ...prev, tags: 'Tối đa 20 thẻ cho mỗi mẫu.' }));
      return;
    }
    if (!tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setTags((prev) => [...prev, trimmed]);
    }
    setTagInput('');
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.tags;
      return next;
    });
  };

  const removeTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const addActivity = (dayNumber: number) => {
    setDays((prev) =>
      prev.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        if (day.activities.length >= 100) return day;
        return {
          ...day,
          activities: [
            ...day.activities,
            createDefaultActivity(day.activities.length + 1),
          ],
        };
      })
    );
  };

  const updateActivity = (
    dayNumber: number,
    actIdx: number,
    patch: Partial<TemplateActivityPayload>
  ) => {
    setDays((prev) =>
      prev.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        return {
          ...day,
          activities: day.activities.map((act, idx) =>
            idx === actIdx ? { ...act, ...patch } : act
          ),
        };
      })
    );
  };

  const moveActivity = (dayNumber: number, actIdx: number, direction: -1 | 1) => {
    setDays((prev) =>
      prev.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        const targetIdx = actIdx + direction;
        if (targetIdx < 0 || targetIdx >= day.activities.length) return day;
        const cloned = [...day.activities];
        const [moved] = cloned.splice(actIdx, 1);
        cloned.splice(targetIdx, 0, moved);
        return {
          ...day,
          activities: cloned.map((act, idx) => ({ ...act, order: idx + 1 })),
        };
      })
    );
  };

  const removeActivity = (dayNumber: number, actIdx: number) => {
    setDays((prev) =>
      prev.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        const remaining = day.activities
          .filter((_, idx) => idx !== actIdx)
          .map((act, idx) => ({ ...act, order: idx + 1 }));
        return { ...day, activities: remaining };
      })
    );
  };

  const validate = (): SaveItineraryTemplateRequest | null => {
    const errors: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedDest = destination.trim();
    const parsedDays = Number(durationDays);
    const parsedBudget = estimatedBudget.trim() ? Number(estimatedBudget) : Number.NaN;

    if (!trimmedName) errors.name = 'Vui lòng nhập tên lịch trình mẫu.';
    else if (trimmedName.length > 160) errors.name = 'Tên mẫu tối đa 160 ký tự.';

    if (!trimmedDest) errors.destination = 'Vui lòng nhập điểm đến.';
    else if (trimmedDest.length > 160) errors.destination = 'Điểm đến tối đa 160 ký tự.';

    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 60) {
      errors.durationDays = 'Thời lượng phải là số nguyên từ 1 đến 60 ngày.';
    }

    if (Number.isNaN(parsedBudget) || parsedBudget < 0) {
      errors.estimatedBudget = 'Ngân sách dự kiến phải lớn hơn hoặc bằng 0.';
    }

    if (description.trim().length > 2000) {
      errors.description = 'Mô tả tối đa 2.000 ký tự.';
    }

    const normalizedDays = createInitialDays(
      Number.isInteger(parsedDays) && parsedDays >= 1 && parsedDays <= 60
        ? parsedDays
        : days.length,
      days
    );

    normalizedDays.forEach((day) => {
      day.activities.forEach((act, idx) => {
        const prefix = `days.${day.dayNumber}.${idx}`;
        if (!act.title.trim()) {
          errors[`${prefix}.title`] = 'Tên hoạt động không được để trống.';
        } else if (act.title.trim().length > 200) {
          errors[`${prefix}.title`] = 'Tên hoạt động tối đa 200 ký tự.';
        }
        if (!TIME_REGEX.test(act.startTime)) {
          errors[`${prefix}.startTime`] = 'Giờ bắt đầu phải theo định dạng HH:mm.';
        }
        if (!TIME_REGEX.test(act.endTime)) {
          errors[`${prefix}.endTime`] = 'Giờ kết thúc phải theo định dạng HH:mm.';
        }
        if (act.note && act.note.length > 2000) {
          errors[`${prefix}.note`] = 'Ghi chú tối đa 2.000 ký tự.';
        }
        const trimmedPlace = act.placeId?.trim();
        if (trimmedPlace && !OBJECT_ID_REGEX.test(trimmedPlace)) {
          errors[`${prefix}.placeId`] = 'Mã địa điểm phải là chuỗi hex 24 ký tự hợp lệ.';
        }
      });
    });

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setSubmitError('Vui lòng kiểm tra lại các trường đang báo lỗi.');
      return null;
    }

    return {
      name: trimmedName,
      description: description.trim(),
      destination: trimmedDest,
      durationDays: parsedDays,
      estimatedBudget: parsedBudget,
      tags,
      days: normalizedDays,
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError('');

    const payload = validate();
    if (!payload) return;

    const handleError = (err: unknown) => {
      const serverFields = extractAdminFieldErrors(err);
      if (Object.keys(serverFields).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...serverFields }));
      }
      const message = getAdminErrorMessage(err, 'Không thể lưu lịch trình mẫu.');
      setSubmitError(message);
      toast.error('Lưu lịch trình mẫu thất bại', { description: message });
    };

    if (isEdit && initialTemplate) {
      updateMutation.mutate(
        { templateId: initialTemplate.id, data: payload },
        {
          onSuccess: () => {
            toast.success(
              initialTemplate.status === 'PUBLISHED'
                ? 'Đã cập nhật mẫu và chuyển về trạng thái bản nháp.'
                : 'Đã cập nhật lịch trình mẫu.'
            );
            onClose();
          },
          onError: handleError,
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          toast.success('Đã tạo lịch trình mẫu mới (bản nháp).');
          onClose();
        },
        onError: handleError,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {isEdit && initialTemplate?.status === 'PUBLISHED' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning-bg px-3.5 py-2.5 text-xs text-ink-primary">
          <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <p>
            Mẫu này đang <strong>đã xuất bản</strong>. Khi lưu thay đổi, mẫu sẽ tự động chuyển về{' '}
            <strong>Bản nháp</strong> và tạm ẩn khỏi thư viện công khai cho đến khi được xuất bản lại.
          </p>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-error/30 bg-error-bg px-3.5 py-2.5 text-xs font-medium text-error"
        >
          {submitError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1">
          <span className="text-xs font-bold text-ink-primary">Tên lịch trình mẫu *</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={160}
            placeholder="Ví dụ: Đà Lạt 3 ngày 2 đêm chill cùng nhóm"
            className="w-full rounded-xl border border-border-default bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {fieldErrors.name && (
            <span className="text-xs text-error">{fieldErrors.name}</span>
          )}
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-bold text-ink-primary">Điểm đến *</span>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            maxLength={160}
            placeholder="Ví dụ: Đà Lạt"
            className="w-full rounded-xl border border-border-default bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {fieldErrors.destination && (
            <span className="text-xs text-error">{fieldErrors.destination}</span>
          )}
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-bold text-ink-primary">Thời lượng (1–60 ngày) *</span>
          <input
            type="number"
            min={1}
            max={60}
            value={durationDays}
            onChange={(e) => handleDurationChange(e.target.value)}
            className="w-full rounded-xl border border-border-default bg-card px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {fieldErrors.durationDays && (
            <span className="text-xs text-error">{fieldErrors.durationDays}</span>
          )}
        </label>

        <VndInput
          label="Ngân sách dự kiến (VNĐ) *"
          placeholder="2.000.000"
          value={estimatedBudget}
          onValueChange={(raw) => setEstimatedBudget(raw)}
          error={fieldErrors.estimatedBudget}
          inputClassName="h-[38px] rounded-xl bg-card px-3 py-2 text-sm"
        />
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-bold text-ink-primary">Mô tả tổng quan</span>
        <textarea
          rows={2}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Gợi ý ngắn về phong cách chuyến đi, đối tượng phù hợp..."
          className="w-full rounded-xl border border-border-default bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        {fieldErrors.description && (
          <span className="text-xs text-error">{fieldErrors.description}</span>
        )}
      </label>

      <div className="space-y-2">
        <span className="text-xs font-bold text-ink-primary">Thẻ (tags)</span>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTag();
              }
            }}
            placeholder="Nhập thẻ rồi Enter (vd: ẩm thực, nghỉ dưỡng)"
            className="flex-1 min-w-[200px] rounded-xl border border-border-default bg-card px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <Button type="button" size="sm" variant="secondary" onClick={addTag}>
            Thêm thẻ
          </Button>
        </div>
        {fieldErrors.tags && <p className="text-xs text-error">{fieldErrors.tags}</p>}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-surface border border-border-subtle px-2.5 py-1 text-xs font-medium text-ink-primary"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={`Xóa thẻ ${tag}`}
                  className="text-ink-secondary hover:text-error cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-ink-primary">
            Hoạt động theo ngày ({days.length} ngày)
          </h3>
          <span className="text-xs text-ink-secondary">
            Thứ tự và khung giờ không được trùng nhau trong cùng một ngày.
          </span>
        </div>

        <div className="max-h-[340px] overflow-y-auto space-y-3 pr-1">
          {days.map((day) => (
            <div
              key={day.dayNumber}
              className="rounded-2xl border border-border-subtle bg-surface/50 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-ink-primary">
                  Ngày {day.dayNumber} ({day.activities.length} hoạt động)
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => addActivity(day.dayNumber)}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Thêm hoạt động
                </Button>
              </div>

              {day.activities.length === 0 ? (
                <p className="text-xs text-ink-secondary italic">
                  Chưa có hoạt động nào trong ngày này.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {day.activities.map((act, actIdx) => {
                    const prefix = `days.${day.dayNumber}.${actIdx}`;
                    return (
                      <div
                        key={`${day.dayNumber}-${actIdx}`}
                        className="rounded-xl border border-border-subtle bg-card p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-ink-secondary">
                            #{actIdx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={actIdx === 0}
                              onClick={() => moveActivity(day.dayNumber, actIdx, -1)}
                              title="Đưa lên"
                              className="p-1 rounded-lg text-ink-secondary hover:bg-surface disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={actIdx === day.activities.length - 1}
                              onClick={() => moveActivity(day.dayNumber, actIdx, 1)}
                              title="Đưa xuống"
                              className="p-1 rounded-lg text-ink-secondary hover:bg-surface disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeActivity(day.dayNumber, actIdx)}
                              title="Xóa hoạt động"
                              className="p-1 rounded-lg text-ink-secondary hover:text-error hover:bg-error-bg cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <div className="sm:col-span-2 space-y-1">
                            <input
                              type="text"
                              value={act.title}
                              onChange={(e) =>
                                updateActivity(day.dayNumber, actIdx, { title: e.target.value })
                              }
                              maxLength={200}
                              placeholder="Tên hoạt động *"
                              className="w-full rounded-lg border border-border-default bg-card px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                            />
                            {fieldErrors[`${prefix}.title`] && (
                              <p className="text-[11px] text-error">
                                {fieldErrors[`${prefix}.title`]}
                              </p>
                            )}
                          </div>

                          <div className="space-y-1">
                            <input
                              type="time"
                              value={act.startTime}
                              onChange={(e) =>
                                updateActivity(day.dayNumber, actIdx, {
                                  startTime: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-border-default bg-card px-2.5 py-1.5 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30"
                            />
                            {fieldErrors[`${prefix}.startTime`] && (
                              <p className="text-[11px] text-error">
                                {fieldErrors[`${prefix}.startTime`]}
                              </p>
                            )}
                          </div>

                          <div className="space-y-1">
                            <input
                              type="time"
                              value={act.endTime}
                              onChange={(e) =>
                                updateActivity(day.dayNumber, actIdx, {
                                  endTime: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-border-default bg-card px-2.5 py-1.5 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30"
                            />
                            {fieldErrors[`${prefix}.endTime`] && (
                              <p className="text-[11px] text-error">
                                {fieldErrors[`${prefix}.endTime`]}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div className="sm:col-span-2 space-y-1">
                            <input
                              type="text"
                              value={act.note ?? ''}
                              onChange={(e) =>
                                updateActivity(day.dayNumber, actIdx, { note: e.target.value })
                              }
                              maxLength={2000}
                              placeholder="Ghi chú (tùy chọn)"
                              className="w-full rounded-lg border border-border-default bg-card px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                            />
                            {fieldErrors[`${prefix}.note`] && (
                              <p className="text-[11px] text-error">
                                {fieldErrors[`${prefix}.note`]}
                              </p>
                            )}
                          </div>

                          <div className="space-y-1">
                            <TemplateActivityPlacePicker
                              placeId={act.placeId}
                              destinationHint={destination}
                              onChange={(nextPlaceId) =>
                                updateActivity(day.dayNumber, actIdx, {
                                  placeId: nextPlaceId,
                                })
                              }
                            />
                            {fieldErrors[`${prefix}.placeId`] && (
                              <p className="text-[11px] text-error">
                                {fieldErrors[`${prefix}.placeId`]}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle pt-4">
        <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          {isEdit ? 'Lưu thay đổi' : 'Tạo lịch trình mẫu'}
        </Button>
      </div>
    </form>
  );
}

export function AdminTemplateFormModal({
  isOpen,
  templateId,
  onClose,
}: AdminTemplateFormModalProps) {
  const detailQuery = useAdminTemplateDetail(isOpen ? templateId : null);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={templateId ? 'Chỉnh sửa lịch trình mẫu' : 'Tạo lịch trình mẫu mới'}
      maxWidth="xl"
    >
      {templateId ? (
        detailQuery.isPending ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-ink-secondary">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-xs">Đang tải chi tiết lịch trình mẫu...</p>
          </div>
        ) : detailQuery.isError || !detailQuery.data ? (
          <div className="space-y-4 py-4">
            <p className="text-sm text-error">
              {getAdminErrorMessage(detailQuery.error, 'Không thể tải chi tiết mẫu.')}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose}>
                Đóng
              </Button>
              <Button variant="primary" onClick={() => void detailQuery.refetch()}>
                Thử lại
              </Button>
            </div>
          </div>
        ) : (
          <AdminTemplateFormBody
            key={`${detailQuery.data.id}-${detailQuery.data.updatedAt}`}
            initialTemplate={detailQuery.data}
            onClose={onClose}
          />
        )
      ) : (
        <AdminTemplateFormBody key="create-new" initialTemplate={null} onClose={onClose} />
      )}
    </Modal>
  );
}
