import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTemplateRecommendations } from '../hooks/useTemplates';
import { TemplateCard } from './TemplateCard';
import { TemplateError, TemplateLoading } from './TemplateStates';

export function RecommendedTemplates({
  destination,
  days,
  budget,
  compact = false,
  layout = 'grid',
  subtitle,
}: {
  destination?: string;
  days?: number;
  budget?: number;
  compact?: boolean;
  layout?: 'grid' | 'list';
  subtitle?: string;
}) {
  const params = {
    destination: destination?.trim() || undefined,
    days: days && days >= 1 && days <= 60 ? days : undefined,
    budget: budget != null && Number.isFinite(budget) && budget >= 0 ? budget : undefined,
    size: compact ? 2 : 3,
  };
  const query = useTemplateRecommendations(params);
  const filters = new URLSearchParams();
  if (destination?.trim()) filters.set('destination', destination.trim());
  const browse = `/templates${filters.size ? `?${filters}` : ''}`;

  return (
    <section
      id="community-guides-section"
      aria-label="Lịch trình mẫu gợi ý"
      className="space-y-4 text-left"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className={`${compact ? 'text-lg' : 'text-xl'} font-bold tracking-tight text-ink-primary`}>
            {compact ? 'Ý tưởng cho hành trình' : 'Khám phá'}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-sm text-ink-secondary">{subtitle}</p>
          )}
        </div>
      </div>

      {query.isPending ? (
        <TemplateLoading layout={layout} />
      ) : query.isError ? (
        <TemplateError error={query.error} retry={() => void query.refetch()} />
      ) : query.data.length > 0 ? (
        <div
          className={
            layout === 'list'
              ? 'flex flex-col gap-3.5'
              : `grid gap-5 ${compact ? 'sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
              }`
          }
        >
          {query.data.map((template, idx) => (
            <TemplateCard
              key={template.id}
              template={template}
              variant={compact && layout === 'grid' ? 'default' : 'home'}
              index={idx}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-border-default bg-card px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-2xs">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-ink-primary">
              Chưa có lịch trình mẫu được xuất bản
            </p>
            <p className="text-sm text-ink-secondary">
              Các lịch trình gợi ý sẽ hiển thị tại đây ngay khi được xuất bản.
            </p>
          </div>
          <Link
            to={browse}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-sm font-bold text-primary hover:text-primary-hover hover:underline"
          >
            <span>Đến thư viện mẫu</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
