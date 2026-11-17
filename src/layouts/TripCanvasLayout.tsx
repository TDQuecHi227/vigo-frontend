import type { ReactNode } from 'react';
import { ListTodo, Map, MessagesSquare } from 'lucide-react';
import { cn } from '@/utils/cn';
export type PlannerView = 'timeline' | 'discussion' | 'map';
export function TripCanvasLayout({ header, sidebar, dock, children, view, onView }: { header: ReactNode; sidebar: ReactNode; dock: ReactNode; children: ReactNode; view: PlannerView; onView: (view: PlannerView) => void }) {
  return <div className="flex h-dvh flex-col overflow-hidden bg-canvas-bg text-text-primary">
    {header}
    <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)] xl:grid-cols-[208px_minmax(0,1fr)_minmax(360px,40%)]">
      <aside className="hidden min-h-0 flex-col overflow-y-auto border-r border-border-subtle bg-white xl:flex" aria-label="Điều hướng chuyến đi">{sidebar}</aside>
      <main id="trip-timeline" className={cn('min-h-0 min-w-0 overflow-y-auto overscroll-contain', view !== 'timeline' && 'hidden md:block')}>{children}</main>
      <aside aria-label="Bản đồ và thảo luận" className={cn('flex min-h-0 min-w-0 flex-col border-l border-border-subtle bg-surface-muted/50', view === 'timeline' && 'hidden md:flex')}>{dock}</aside>
    </div>
    <nav className="grid shrink-0 grid-cols-3 border-t border-border-subtle bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Không gian chuyến đi">{([{ key: 'timeline', label: 'Lịch trình', icon: ListTodo }, { key: 'discussion', label: 'Thảo luận', icon: MessagesSquare }, { key: 'map', label: 'Bản đồ', icon: Map }] as const).map(({ key, label, icon: Icon }) => <button key={key} onClick={() => onView(key)} aria-current={view === key ? 'page' : undefined} className={cn('flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold', view === key ? 'text-brand-primary-dark' : 'text-text-secondary')}><Icon size={20} />{label}</button>)}</nav>
  </div>;
}
