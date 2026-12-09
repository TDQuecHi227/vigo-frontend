import type { ReactNode } from 'react';
import { CircleAlert, Info } from 'lucide-react';

export function FormMessage({ children, info = false }: { children: ReactNode; info?: boolean }) {
  const Icon = info ? Info : CircleAlert;
  return (
    <div role={info ? 'status' : 'alert'} className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-5 ${info ? 'border-border-subtle bg-surface-muted text-text-body' : 'border-status-danger-border bg-status-danger-bg/40 text-status-danger'}`}>
      <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
