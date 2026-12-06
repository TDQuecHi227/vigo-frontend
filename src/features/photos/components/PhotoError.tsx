import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { photoErrorMessage } from '../utils/photoRules';

export function PhotoError({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div role="alert" className="space-y-3 rounded-xl border border-status-danger-border bg-status-danger-bg p-4 text-sm text-ink"><p className="flex items-start gap-2 leading-6"><AlertCircle size={17} className="mt-1 shrink-0 text-status-danger" />{photoErrorMessage(error)}</p>{retry && <Button variant="secondary" size="sm" onClick={retry}>Thử lại</Button>}</div>;
}
