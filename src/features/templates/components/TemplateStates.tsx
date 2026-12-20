import { AlertCircle, Route } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { templateErrorMessage } from '../utils/templatePresentation';

export function TemplateError({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div role="alert" className="space-y-3 rounded-2xl border border-error/30 bg-error-bg p-5 text-sm text-ink-primary"><p className="flex items-start gap-2 leading-6"><AlertCircle size={18} className="mt-1 shrink-0 text-error" />{templateErrorMessage(error)}</p>{retry && <Button size="sm" variant="secondary" onClick={retry}>Thử lại</Button>}</div>;
}
export function TemplateLoading({ layout = 'grid' }: { layout?: 'grid' | 'list' }) {
  if (layout === 'list') {
    return (
      <div role="status" aria-busy="true" aria-label="Đang tải lịch trình mẫu" className="flex flex-col gap-3.5">
        {[0, 1, 2].map((id) => (
          <div key={id} className="flex flex-col sm:flex-row gap-4 animate-pulse rounded-2xl border border-border-subtle bg-card p-3.5 shadow-sm">
            <div className="h-40 sm:h-28 w-full sm:w-36 shrink-0 rounded-xl bg-surface" />
            <div className="flex-1 space-y-2.5 py-1">
              <div className="h-4 w-1/2 rounded bg-secondary-soft" />
              <div className="h-3.5 w-3/4 rounded bg-surface" />
              <div className="h-3.5 w-1/3 rounded bg-surface" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return <div role="status" aria-busy="true" aria-label="Đang tải lịch trình mẫu" className="grid gap-4 sm:grid-cols-2">{[0, 1].map((id) => <div key={id} className="animate-pulse space-y-4 rounded-2xl border border-border-default bg-white p-6"><div className="h-4 w-1/3 rounded bg-secondary-soft" /><div className="h-6 w-3/4 rounded bg-secondary-soft" /><div className="h-20 rounded bg-surface" /></div>)}</div>;
}
export function TemplateEmpty({ title = 'Chưa có lịch trình mẫu phù hợp', children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-border-default bg-white px-5 py-10 text-center"><Route size={28} className="mx-auto text-ink-primary" /><h3 className="mt-4 text-lg font-bold text-ink-primary">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-secondary">{children}</p>{action && <div className="mt-4">{action}</div>}</div>;
}
