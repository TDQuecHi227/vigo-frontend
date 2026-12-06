import { useId, useState, type FormEvent } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { TemplateFilterValues } from '../types/template.types';
import { filterNames, validateFilters } from '../utils/templateFilters';

export function TemplateFilters({ values, onApply, onReset }: { values: TemplateFilterValues; onApply: (values: TemplateFilterValues) => void; onReset: () => void }) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = Object.fromEntries(filterNames.map((key) => [key, String(data.get(key) || '')])) as unknown as TemplateFilterValues;
    const problem = validateFilters(next);
    setError(problem);
    if (!problem) onApply(next);
  }
  return <details open className="self-start rounded-2xl border border-border-warm bg-white p-5 lg:sticky lg:top-20">
    <summary className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-bold text-ink"><SlidersHorizontal size={16} />Lọc lịch trình</summary>
    <form onSubmit={submit} aria-label="Bộ lọc lịch trình mẫu" className="mt-4 space-y-4">
      <Input label="Điểm đến" name="destination" defaultValue={values.destination} maxLength={160} placeholder="Đà Nẵng, Đà Lạt…" />
      <fieldset><legend className="mb-2 text-xs font-bold text-ink">Số ngày</legend><div className="grid min-w-0 grid-cols-2 gap-3"><Input label="Từ" name="minDays" type="number" min={1} max={60} step={1} defaultValue={values.minDays} placeholder="1" /><Input label="Đến" name="maxDays" type="number" min={1} max={60} step={1} defaultValue={values.maxDays} placeholder="60" /></div></fieldset>
      <fieldset><legend className="mb-2 text-xs font-bold text-ink">Ngân sách dự kiến (đ)</legend><div className="grid min-w-0 grid-cols-2 gap-3"><Input label="Tối thiểu" name="minBudget" type="number" min={0} step="any" defaultValue={values.minBudget} placeholder="0" /><Input label="Tối đa" name="maxBudget" type="number" min={0} step="any" defaultValue={values.maxBudget} placeholder="Không giới hạn" /></div></fieldset>
      <Input label="Hoạt động" name="activity" maxLength={200} defaultValue={values.activity} placeholder="Ăn sáng" helperText="Tìm theo tên hoạt động trong mẫu." />
      <Input label="Thẻ lịch trình" name="tag" maxLength={40} defaultValue={values.tag} placeholder="gia-dinh" helperText="Nhập một thẻ chính xác." />
      {error && <p id={`${id}-error`} role="alert" className="text-xs leading-5 text-status-danger">{error}</p>}
      <Button type="submit" className="w-full" aria-describedby={error ? `${id}-error` : undefined}>Áp dụng bộ lọc</Button><Button variant="ghost" className="w-full" onClick={() => { setError(null); onReset(); }}>Đặt lại</Button>
    </form>
  </details>;
}
