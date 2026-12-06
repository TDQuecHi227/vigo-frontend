import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { activityLogErrorMessage } from '../utils/activityLogPresentation';

export function ActivityLogError({ error, onRetry, retrying }: { error: unknown; onRetry: () => void; retrying: boolean }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border border-status-danger-border bg-status-danger-bg p-4">
      <CircleAlert size={20} className="mt-0.5 shrink-0 text-status-danger" aria-hidden="true" />
      <div className="space-y-3">
        <p className="text-sm leading-6 text-ink">{activityLogErrorMessage(error)}</p>
        <Button size="sm" variant="secondary" disabled={retrying} onClick={onRetry}>Thử lại</Button>
      </div>
    </div>
  );
}
