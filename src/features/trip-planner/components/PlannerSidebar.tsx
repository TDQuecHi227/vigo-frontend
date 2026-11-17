import { CalendarDays, Compass, Wallet, ArrowUpRight } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { ItineraryDay } from '../types/planner.types';
import { dayLabel } from '../utils/schedule';

export function PlannerSidebar({ days, selectedDay, onDay, onExplore, budget, canEdit, onSettings }: { days: ItineraryDay[]; selectedDay?: string; onDay: (day: string) => void; onExplore: () => void; budget: number; canEdit: boolean; onSettings: () => void }) {
  return <div className="flex min-h-full flex-col gap-7 px-4 py-6">
    <div><h2 className="px-3 text-xs font-bold uppercase tracking-wider text-text-secondary">Tổng quan</h2><button className="mt-3 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold hover:bg-surface-muted" onClick={onExplore}><Compass size={17} className="text-brand-primary" />Khám phá</button></div>
    <div><h2 className="mb-3 flex items-center gap-2 px-3 text-xs font-bold uppercase tracking-wider text-text-secondary"><CalendarDays size={14} />Hành trình</h2><nav aria-label="Các ngày lịch trình" className="space-y-1">{days.map((day) => <button key={day.id} onClick={() => onDay(day.id)} aria-current={day.id === selectedDay ? 'date' : undefined} className={cn('flex min-h-12 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-xs transition-colors', day.id === selectedDay ? 'bg-brand-primary-light font-bold text-brand-primary-dark' : 'text-text-secondary hover:bg-surface-muted')}><span className="capitalize">{dayLabel(day.date)}</span><span className="text-[10px]">{day.items.length}</span></button>)}</nav></div>
    <div className="mt-auto rounded-2xl border border-border-subtle bg-canvas-bg p-4"><h2 className="flex items-center gap-2 text-xs font-bold"><Wallet size={16} />Ngân sách dự kiến</h2><p className="mt-3 break-words text-xl font-extrabold tracking-tight">{Number.isFinite(budget) ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(budget) : 'Chưa dự tính'}</p>{canEdit && <button className="auth-link mt-3 flex min-h-9 items-center gap-1 text-[11px]" onClick={onSettings}>Chỉnh sửa ngân sách <ArrowUpRight size={12} /></button>}</div>
  </div>;
}
