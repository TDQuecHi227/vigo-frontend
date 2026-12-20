import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { photoErrorMessage } from '../utils/photoRules';

export function PhotoError({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div role="alert" className="space-y-3 rounded-xl border border-error/30 bg-error-bg p-4 text-sm text-ink-primary"><p className="flex items-start gap-2 leading-6"><AlertCircle size={17} className="mt-1 shrink-0 text-error" />{photoErrorMessage(error)}</p>{retry && <Button variant="secondary" size="sm" onClick={retry}>Thử lại</Button>}</div>;
}
