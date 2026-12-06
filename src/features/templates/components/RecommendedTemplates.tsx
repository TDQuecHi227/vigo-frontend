import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useTemplateRecommendations } from '../hooks/useTemplates';
import { TemplateCard } from './TemplateCard';
import { TemplateEmpty, TemplateError, TemplateLoading } from './TemplateStates';

export function RecommendedTemplates({ destination, days, budget, compact = false }: { destination?: string; days?: number; budget?: number; compact?: boolean }) {
  const params = { destination: destination?.trim() || undefined, days: days && days >= 1 && days <= 60 ? days : undefined, budget: budget != null && Number.isFinite(budget) && budget >= 0 ? budget : undefined, size: compact ? 2 : 3 };
  const query = useTemplateRecommendations(params);
  const filters = new URLSearchParams();
  if (destination?.trim()) filters.set('destination', destination.trim());
  const browse = `/templates${filters.size ? `?${filters}` : ''}`;
  return <section id="community-guides-section" aria-label="Lịch trình mẫu gợi ý" className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className={`${compact ? 'text-lg' : 'text-2xl'} flex items-center gap-2 font-bold text-ink`}><BookOpen size={compact ? 19 : 23} className="shrink-0 text-deep-teal" />{compact ? 'Ý tưởng cho hành trình' : 'Khám phá lịch trình mẫu'}</h2><p className="mt-2 text-sm leading-6 text-coastal-slate">{destination ? 'Gợi ý theo điểm đến, thời gian và ngân sách của chuyến đi. Mở mẫu để xem kế hoạch và tạo một chuyến đi riêng.' : 'Những lịch trình đã xuất bản để bạn tham khảo và bắt đầu chuyến đi mới.'}</p></div><Link to={browse} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full border border-border-warm bg-white px-4 text-xs font-bold text-deep-teal hover:bg-aqua-foam">Xem tất cả<ArrowRight size={14} /></Link></div>
    {query.isPending ? <TemplateLoading /> : query.isError ? <TemplateError error={query.error} retry={() => void query.refetch()} /> : query.data.length ? <div className={`grid gap-4 ${compact ? 'sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>{query.data.map((template) => <TemplateCard key={template.id} template={template} />)}</div> : <TemplateEmpty title="Chưa có mẫu được xuất bản" action={<Link to={browse} className="inline-flex min-h-10 items-center px-3 text-sm font-bold text-deep-teal">Đến thư viện mẫu</Link>}>Các lịch trình mới sẽ được hiển thị tại đây khi được xuất bản.</TemplateEmpty>}
  </section>;
}
