import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { CalendarDays, Copy } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { ItineraryTemplate } from '../types/template.types';
import { useCopyTemplate } from '../hooks/useTemplates';
import { copyTemplateInput, templateBudget, templateEndDate, todayInVietnam } from '../utils/templatePresentation';
import { TemplateError } from './TemplateStates';

export function CopyTemplateDialog({ template, onClose }: { template: ItineraryTemplate; onClose: () => void }) {
  const [values, setValues] = useState(() => ({ name: template.name, startDate: todayInVietnam(), budget: String(template.estimatedBudget) }));
  const [error, setError] = useState<string | null>(null);
  const mutation = useCopyTemplate(template.id);
  const end = templateEndDate(values.startDate, template.durationDays);
  const uncertain = isAxiosError(mutation.error) && !mutation.error.response;
  function submit(event: FormEvent) {
    event.preventDefault();
    if (mutation.isPending) return;
    const result = copyTemplateInput(values);
    setError(result.error || null);
    if (result.body) mutation.mutate(result.body);
  }
  return <Modal title="Tạo chuyến đi từ mẫu" description={template.name} onClose={() => { if (!mutation.isPending) onClose(); }}>
    <form onSubmit={submit} className="space-y-5">
      <fieldset disabled={mutation.isPending} className="space-y-4">
        <Input label="Tên chuyến đi của bạn" required maxLength={160} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} />
        <Input label="Ngày bắt đầu" type="date" required value={values.startDate} onChange={(event) => setValues({ ...values, startDate: event.target.value })} />
        <Input label="Ngân sách dự kiến (đ)" type="number" min={0} step="any" value={values.budget} placeholder={String(template.estimatedBudget)} onChange={(event) => setValues({ ...values, budget: event.target.value })} helperText={`Bỏ trống để dùng ngân sách của mẫu: ${templateBudget(template.estimatedBudget)}.`} />
      </fieldset>
      <div className="rounded-xl border border-secondary-soft bg-surface p-4 text-sm leading-6 text-ink-secondary"><p className="flex items-center gap-2 font-semibold text-ink-primary"><CalendarDays size={16} />{template.durationDays} ngày tại {template.destination}</p>{end && <p className="mt-1">Ngày kết thúc: <time dateTime={end}>{new Date(`${end}T12:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })}</time></p>}<p className="mt-2">Lịch trình được sao chép vào chuyến đi mới. Bạn có thể chỉnh sửa riêng mà không thay đổi mẫu gốc.</p></div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      {mutation.isError && <TemplateError error={mutation.error} />}
      {uncertain && <p className="rounded-xl bg-surface p-3 text-xs leading-6 text-ink-secondary">Chưa xác nhận được kết quả tạo chuyến đi. Hãy kiểm tra <Link to="/home" className="font-bold text-ink-primary underline">Chuyến đi của tôi</Link> trước khi gửi lại để tránh tạo trùng.</p>}
      <div className="flex flex-wrap justify-end gap-2"><Button variant="ghost" disabled={mutation.isPending} onClick={onClose}>Quay lại</Button><Button type="submit" variant="cta" size="sm" className="min-h-11 px-5" isLoading={mutation.isPending} leftIcon={<Copy size={15} />}>Tạo chuyến đi</Button></div>
    </form>
  </Modal>;
}
