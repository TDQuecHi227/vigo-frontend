import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { errorMessage, apiErrorCode } from '@/lib/apiError';

export function QueryError({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div role="alert" className="rounded-xl border border-border-subtle bg-surface-card p-4 text-sm">
    <div className="flex items-start gap-2"><CircleAlert size={17} className="mt-0.5 shrink-0 text-brand-primary-dark" /><p className="leading-6">{errorMessage(error)}</p></div>
    {retry && apiErrorCode(error) !== 'INTERACTION_NOT_CONFIGURED' && <Button size="sm" variant="secondary" className="mt-3" onClick={retry} leftIcon={<RefreshCw size={14} />}>Tải lại</Button>}
  </div>;
}
export function LoadingState({ label = 'Đang tải dữ liệu…' }: { label?: string }) {
  return <div role="status" className="animate-pulse space-y-3 p-5"><p className="text-xs text-text-secondary">{label}</p><div className="h-4 w-2/3 rounded bg-surface-muted" /><div className="h-16 rounded-xl bg-surface-muted" /></div>;
}
