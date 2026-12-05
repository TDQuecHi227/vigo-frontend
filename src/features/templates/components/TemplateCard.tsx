import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, MapPin, Route } from 'lucide-react';
import type { ItineraryTemplate } from '../types/template.types';
import { activityCount, templateBudget } from '../utils/templatePresentation';

export function TemplateCard({ template }: { template: ItineraryTemplate }) {
  const location = useLocation();
  const from = location.pathname === '/templates' ? `${location.pathname}${location.search}` : '/templates';
  return <article className="flex min-w-0 flex-col rounded-2xl border border-border-warm bg-white transition-colors hover:border-aqua-splash">
    <div className="flex items-center justify-between gap-3 border-b border-border-warm bg-aqua-foam/70 px-5 py-4"><p className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-deep-teal"><MapPin size={14} className="shrink-0" /><span className="truncate">{template.destination}</span></p><span className="shrink-0 text-xs text-coastal-slate">{template.durationDays} ngày</span></div>
    <div className="flex flex-1 flex-col p-5"><h3 className="break-words text-lg font-bold leading-6 text-ink"><Link to={`/templates/${template.id}`} state={{ from }} className="rounded hover:text-deep-teal focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-deep-teal">{template.name}</Link></h3>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-coastal-slate">{template.description || 'Khám phá lịch trình từng ngày và điều chỉnh cho chuyến đi của bạn.'}</p>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-coastal-slate"><span className="inline-flex items-center gap-1"><CalendarDays size={13} />{template.durationDays} ngày</span><span className="inline-flex items-center gap-1"><Route size={13} />{activityCount(template)} hoạt động</span></div>
      {template.tags.length > 0 && <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Thẻ lịch trình">{template.tags.slice(0, 3).map((tag) => <li key={tag} className="max-w-full truncate rounded-md bg-sand px-2 py-1 text-[11px] text-coastal-slate">#{tag}</li>)}</ul>}
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border-warm pt-4"><div><p className="text-[11px] text-coastal-slate">Ngân sách dự kiến</p><p className="mt-1 text-base font-bold text-ink">{templateBudget(template.estimatedBudget)}</p></div><Link to={`/templates/${template.id}`} state={{ from }} aria-label={`Xem lịch trình ${template.name}`} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-bold text-deep-teal hover:bg-aqua-foam">Xem lịch trình<ArrowUpRight size={15} /></Link></div>
    </div>
  </article>;
}
