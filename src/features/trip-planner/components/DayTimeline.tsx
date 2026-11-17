import { CalendarCheck, Clock3, MessageCircle, Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PlaceLabel } from '@/features/place/components/PlaceLabel';
import type { ItineraryItemResponse } from '@/features/trip/types/trip.types';
import type { ItineraryDay } from '../types/planner.types';
import { dayLabel } from '../utils/schedule';
import { cn } from '@/utils/cn';

export function DayTimeline({ day, selectedItem, writable, onSelect, onCreate, onEdit }: { day: ItineraryDay; selectedItem?: string; writable: boolean; onSelect: (id: string) => void; onCreate: () => void; onEdit: (item: ItineraryItemResponse) => void }) {
  return <section aria-label={dayLabel(day.date)} className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand-primary-dark">Ngày {day.dayNumber}</p><h2 className="mt-1 text-xl font-extrabold capitalize tracking-tight">{dayLabel(day.date)}</h2></div><span className="rounded-full bg-surface-muted px-3 py-1.5 text-[11px] font-semibold text-text-secondary">{day.items.length} hoạt động</span></div>
    {!day.items.length && <div className="rounded-2xl border border-dashed border-border-subtle bg-white p-8 text-center"><CalendarCheck size={27} className="mx-auto text-text-secondary" /><h3 className="mt-4 text-sm font-semibold">Một ngày còn nhiều khoảng trống</h3><p className="mx-auto mt-2 max-w-xs text-xs leading-6 text-text-secondary">{writable ? 'Thêm hoạt động đầu tiên, rồi cùng nhóm chọn địa điểm phù hợp.' : 'Nhóm chưa thêm hoạt động cho ngày này.'}</p></div>}
    <ol className="space-y-4">{[...day.items].sort((a, b) => a.order - b.order).map((item, index) => <li key={item.id} id={`activity-${item.id}`} className={cn('scroll-mt-5 rounded-2xl border bg-white transition-shadow', selectedItem === item.id ? 'border-brand-primary shadow-sm ring-1 ring-brand-primary/10' : 'border-border-subtle')}>
      <button className="w-full p-4 text-left sm:p-5" aria-pressed={selectedItem === item.id} onClick={() => onSelect(item.id)}>
        <div className="flex items-center justify-between gap-2"><span className="grid size-6 place-items-center rounded-lg bg-brand-primary-light text-[11px] font-extrabold text-brand-primary-dark">{index + 1}</span><span className="flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-[10px] font-semibold text-text-secondary"><Clock3 size={11} />{item.startTime || '—'} – {item.endTime || '—'}</span></div>
        <h3 className="mt-3 text-sm font-bold leading-6 sm:text-base">{item.title}</h3>{item.note && <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-6 text-text-secondary">{item.note}</p>}{item.placeId ? <PlaceLabel placeId={item.placeId} /> : <p className="mt-2 text-[11px] text-text-secondary">Chưa chốt địa điểm · Cùng đề xuất trong phần thảo luận</p>}
      </button>
      <div className="flex items-center justify-between border-t border-border-subtle px-3 py-2"><Button size="sm" variant="ghost" onClick={() => onSelect(item.id)} leftIcon={<MessageCircle size={14} />}>Thảo luận</Button>{writable && <Button size="sm" variant="ghost" onClick={() => onEdit(item)} leftIcon={<Pencil size={13} />}>Chỉnh sửa</Button>}</div>
    </li>)}</ol>
    {writable && <Button className="w-full border border-dashed border-brand-primary/30 bg-brand-primary-light/50 text-brand-primary-dark hover:bg-brand-primary-light" variant="ghost" onClick={onCreate} leftIcon={<Plus size={18} />}>Thêm hoạt động</Button>}
  </section>;
}
