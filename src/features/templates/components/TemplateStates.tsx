import { AlertCircle, Route } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { templateErrorMessage } from '../utils/templatePresentation';

export function TemplateError({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div role="alert" className="space-y-3 rounded-2xl border border-status-danger-border bg-status-danger-bg p-5 text-sm text-ink"><p className="flex items-start gap-2 leading-6"><AlertCircle size={18} className="mt-1 shrink-0 text-status-danger" />{templateErrorMessage(error)}</p>{retry && <Button size="sm" variant="secondary" onClick={retry}>Thử lại</Button>}</div>;
}
export function TemplateLoading() {
  return <div role="status" aria-busy="true" aria-label="Đang tải lịch trình mẫu" className="grid gap-4 sm:grid-cols-2">{[0, 1].map((id) => <div key={id} className="animate-pulse space-y-4 rounded-2xl border border-border-warm bg-white p-6"><div className="h-4 w-1/3 rounded bg-aqua-mist" /><div className="h-6 w-3/4 rounded bg-aqua-mist" /><div className="h-20 rounded bg-aqua-foam" /></div>)}</div>;
}
export function TemplateEmpty({ title = 'Chưa có lịch trình mẫu phù hợp', children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-border-warm bg-white px-5 py-10 text-center"><Route size={28} className="mx-auto text-deep-teal" /><h3 className="mt-4 text-lg font-bold text-ink">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-coastal-slate">{children}</p>{action && <div className="mt-4">{action}</div>}</div>;
}
