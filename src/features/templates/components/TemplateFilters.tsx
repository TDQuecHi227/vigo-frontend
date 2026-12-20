import { useId, useState, type FormEvent } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { VndInput } from '@/components/ui/VndInput';
import type { TemplateFilterValues } from '../types/template.types';
import { filterNames, validateFilters } from '../utils/templateFilters';

const POPULAR_TAGS = [
  { value: 'gia-dinh', label: 'Gia đình' },
  { value: 'nhom-ban', label: 'Nhóm bạn' },
  { value: 'bien', label: 'Biển' },
  { value: 'nui', label: 'Núi' },
  { value: 'am-thuc', label: 'Ẩm thực' },
  { value: 'nghi-duong', label: 'Nghỉ dưỡng' },
  { value: 'cuoi-tuan', label: 'Cuối tuần' },
] as const;

export function TemplateFilters({
  values,
  onApply,
  onReset,
}: {
  values: TemplateFilterValues;
  onApply: (values: TemplateFilterValues) => void;
  onReset: () => void;
}) {
  const id = useId();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [minBudget, setMinBudget] = useState(values.minBudget);
  const [maxBudget, setMaxBudget] = useState(values.maxBudget);
  const [tag, setTag] = useState(values.tag);

  const activeCount = filterNames.filter((key) => Boolean(values[key]?.trim())).length;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = Object.fromEntries(
      filterNames.map((key) => [key, String(data.get(key) || '')])
    ) as unknown as TemplateFilterValues;
    const problem = validateFilters(next);
    setError(problem);
    if (!problem) {
      onApply(next);
      setMobileOpen(false);
    }
  }

  return (
    <div className="self-start rounded-2xl border border-border-default bg-white p-5 lg:sticky lg:top-20">
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-expanded={mobileOpen}
        aria-controls={`${id}-form`}
        className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 text-sm font-bold text-ink-primary lg:hidden"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal size={16} />
          <span>Lọc lịch trình</span>
          {activeCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[11px] font-bold text-primary">
              {activeCount}
            </span>
          )}
        </span>
        <ChevronDown
          size={16}
          className={`text-ink-secondary transition-transform duration-200 ${mobileOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div className="hidden min-h-10 items-center gap-2 text-sm font-bold text-ink-primary lg:flex">
        <SlidersHorizontal size={16} />
        <span>Lọc lịch trình</span>
      </div>

      <form
        id={`${id}-form`}
        onSubmit={submit}
        aria-label="Bộ lọc lịch trình mẫu"
        className={`mt-4 space-y-4 ${mobileOpen ? 'block' : 'hidden lg:block'}`}
      >
        <Input
          label="Điểm đến"
          name="destination"
          defaultValue={values.destination}
          maxLength={160}
          placeholder="Đà Nẵng, Đà Lạt…"
        />

        <fieldset>
          <legend className="mb-2 text-xs font-bold text-ink-primary">Số ngày</legend>
          <div className="grid min-w-0 grid-cols-2 gap-3">
            <Input
              label="Từ"
              name="minDays"
              type="number"
              min={1}
              max={60}
              step={1}
              defaultValue={values.minDays}
              placeholder="1"
            />
            <Input
              label="Đến"
              name="maxDays"
              type="number"
              min={1}
              max={60}
              step={1}
              defaultValue={values.maxDays}
              placeholder="60"
            />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-xs font-bold text-ink-primary">Ngân sách dự kiến (VNĐ)</legend>
          <div className="grid min-w-0 grid-cols-2 gap-3">
            <VndInput
              label="Tối thiểu"
              name="minBudget"
              value={minBudget}
              onValueChange={(raw) => setMinBudget(raw)}
              placeholder="0"
            />
            <VndInput
              label="Tối đa"
              name="maxBudget"
              value={maxBudget}
              onValueChange={(raw) => setMaxBudget(raw)}
              placeholder="Không giới hạn"
            />
          </div>
        </fieldset>

        <Input
          label="Hoạt động"
          name="activity"
          maxLength={200}
          defaultValue={values.activity}
          placeholder="Ăn sáng"
          helperText="Tìm theo tên hoạt động trong mẫu."
        />

        <div className="space-y-2">
          <Input
            label="Thẻ lịch trình"
            name="tag"
            maxLength={40}
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="gia-dinh"
            helperText="Chọn nhanh thẻ gợi ý hoặc nhập thẻ chính xác."
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Thẻ lịch trình gợi ý">
            {POPULAR_TAGS.map((item) => {
              const isSelected = tag.trim() === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setTag((prev) => (prev.trim() === item.value ? '' : item.value))}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary/10 font-semibold text-primary'
                      : 'border-border-default bg-surface text-ink-secondary hover:border-ink-muted hover:text-ink-primary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p id={`${id}-error`} role="alert" className="text-xs leading-5 text-error">
            {error}
          </p>
        )}

        <Button
          type="submit"
          className="w-full"
          aria-describedby={error ? `${id}-error` : undefined}
        >
          Áp dụng bộ lọc
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={() => {
            setError(null);
            setMinBudget('');
            setMaxBudget('');
            setTag('');
            onReset();
          }}
        >
          Đặt lại
        </Button>
      </form>
    </div>
  );
}
