import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, MapPin, Route } from 'lucide-react';
import type { ItineraryTemplate } from '../types/template.types';
import { activityCount, templateBudget } from '../utils/templatePresentation';

const LOCAL_FALLBACK_COVER = '/images/dest-sapa-800.jpg';
const TEMPLATE_COVER_POOL = [
  'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
  LOCAL_FALLBACK_COVER,
];

const HOME_TAG_STYLE = 'bg-surface text-ink-secondary border border-border-subtle';

function resolveTemplateCover(destination: string, index = 0): string {
  const norm = destination.toLowerCase();
  if (norm.includes('sa pa') || norm.includes('sapa') || norm.includes('hà giang') || norm.includes('đà lạt')) {
    return TEMPLATE_COVER_POOL[3];
  }
  if (norm.includes('hạ long') || norm.includes('ninh bình') || norm.includes('tràng an')) {
    return TEMPLATE_COVER_POOL[1];
  }
  if (norm.includes('phú quốc') || norm.includes('nha trang') || norm.includes('quy nhơn')) {
    return TEMPLATE_COVER_POOL[2];
  }
  if (norm.includes('hội an') || norm.includes('đà nẵng') || norm.includes('huế') || norm.includes('hà nội')) {
    return TEMPLATE_COVER_POOL[0];
  }
  return TEMPLATE_COVER_POOL[index % TEMPLATE_COVER_POOL.length];
}

export function TemplateCard({
  template,
  variant = 'default',
  index = 0,
}: {
  template: ItineraryTemplate;
  variant?: 'default' | 'home' | 'compact';
  index?: number;
}) {
  const location = useLocation();
  const from = location.pathname === '/templates' ? `${location.pathname}${location.search}` : '/templates';
  const [coverSrc, setCoverSrc] = useState(() => resolveTemplateCover(template.destination, index));

  if (variant === 'compact') {
    return (
      <article className="group relative flex w-full flex-col text-left">
        <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-secondary-soft">
          <img
            src={coverSrc}
            alt=""
            onError={() => {
              if (coverSrc !== LOCAL_FALLBACK_COVER) {
                setCoverSrc(LOCAL_FALLBACK_COVER);
              }
            }}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        <h3 className="mt-2.5 text-[16px] font-semibold leading-snug text-ink-primary line-clamp-2">
          <Link
            to={`/templates/${template.id}`}
            state={{ from }}
            className="rounded after:absolute after:inset-0 after:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {template.name}
          </Link>
        </h3>

        <p className="mt-1 text-[14px] leading-snug text-ink-secondary line-clamp-1">
          {template.durationDays} ngày · {activityCount(template)} hoạt động
        </p>

        <div className="mt-1.5 flex items-center gap-1.5 text-[14px] text-ink-secondary min-w-0">
          <img
            src="/vigo-icon.png"
            alt=""
            aria-hidden="true"
            className="size-4 shrink-0 rounded-full object-cover"
          />
          <span className="truncate">ViGo</span>
        </div>
      </article>
    );
  }

  if (variant === 'home') {
    return (
      <article className="group relative flex flex-col sm:flex-row gap-4 rounded-2xl border border-border-subtle bg-card p-3.5 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md">
        <div className="h-40 sm:h-28 w-full sm:w-36 shrink-0 overflow-hidden rounded-xl bg-secondary-soft">
          <img
            src={coverSrc}
            alt=""
            onError={() => {
              if (coverSrc !== LOCAL_FALLBACK_COVER) {
                setCoverSrc(LOCAL_FALLBACK_COVER);
              }
            }}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1 flex flex-col justify-between text-left">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-bold leading-snug text-ink-primary line-clamp-1">
                <Link
                  to={`/templates/${template.id}`}
                  state={{ from }}
                  className="rounded after:absolute after:inset-0 after:z-10 group-hover:text-primary transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {template.name}
                </Link>
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary line-clamp-2">
                {template.description || 'Khám phá lịch trình từng ngày và điều chỉnh linh hoạt cho chuyến đi của bạn.'}
              </p>
            </div>

            <span
              aria-hidden="true"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary transition-colors group-hover:bg-primary-hover group-hover:text-white"
            >
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1 font-semibold text-ink-primary">
                <MapPin className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                {template.destination}
              </span>
              <span>{template.durationDays} ngày</span>
              <span>{activityCount(template)} hoạt động</span>
              <span className="font-bold text-ink-primary tabular-nums">
                {templateBudget(template.estimatedBudget)}
              </span>
            </div>

            {template.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {template.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${HOME_TAG_STYLE}`}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-border-default bg-card shadow-2xs transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-center justify-between gap-3 border-b border-border-default bg-surface/70 px-5 py-4">
        <p className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink-primary">
          <MapPin size={14} className="shrink-0" />
          <span className="truncate">{template.destination}</span>
        </p>
        <span className="shrink-0 text-xs text-ink-secondary">{template.durationDays} ngày</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="break-words text-lg font-bold leading-6 text-ink-primary">
          <Link
            to={`/templates/${template.id}`}
            state={{ from }}
            className="rounded hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            {template.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-secondary">
          {template.description || 'Khám phá lịch trình từng ngày và điều chỉnh cho chuyến đi của bạn.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={13} />
            {template.durationDays} ngày
          </span>
          <span className="inline-flex items-center gap-1">
            <Route size={13} />
            {activityCount(template)} hoạt động
          </span>
        </div>
        {template.tags.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Thẻ lịch trình">
            {template.tags.slice(0, 3).map((tag) => (
              <li
                key={tag}
                className="max-w-full truncate rounded-md bg-surface px-2 py-1 text-[11px] text-ink-secondary"
              >
                #{tag}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border-default pt-4">
          <div>
            <p className="text-[11px] text-ink-secondary">Ngân sách dự kiến</p>
            <p className="mt-1 text-base font-bold text-ink-primary">{templateBudget(template.estimatedBudget)}</p>
          </div>
          <Link
            to={`/templates/${template.id}`}
            state={{ from }}
            aria-label={`Xem lịch trình ${template.name}`}
            className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-bold text-ink-primary hover:bg-surface"
          >
            Xem lịch trình
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
