import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { notificationErrorMessage } from '../utils/notificationPresentation';

export function NotificationError({ error, onRetry, retrying = false }: { error: unknown; onRetry?: () => void; retrying?: boolean }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4">
      <CircleAlert size={19} className="mt-0.5 shrink-0 text-status-danger" />
      <div className="space-y-3"><p className="text-sm leading-6 text-ink">{notificationErrorMessage(error)}</p>{onRetry && <Button size="sm" variant="secondary" disabled={retrying} onClick={onRetry}>Thử lại</Button>}</div>
    </div>
  );
}
