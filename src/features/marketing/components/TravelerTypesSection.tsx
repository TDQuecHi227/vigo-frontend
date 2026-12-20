import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';
import { ScrollReveal } from './ScrollReveal';
import { travelerTypes } from '../data/landingMockData';

interface TravelerTypesSectionProps {
  primaryStartRoute: string;
  primaryStartState?: { returnTo: string };
}

const BADGE_CONTRAST: Record<string, string> = {
  solo: 'bg-white border border-border-default text-ink-primary',
  'couple-family': 'bg-white border border-secondary-hover/45 text-secondary-hover',
  group: 'bg-white border border-primary-hover/45 text-primary-active',
};

export function TravelerTypesSection({
  primaryStartRoute,
  primaryStartState,
}: TravelerTypesSectionProps) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
      <div className="text-center space-y-2.5 max-w-2xl mx-auto">
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-ink-primary leading-[1.2] text-balance">
          Một công cụ cho mọi kiểu hội bạn
        </h2>
        <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
          Từ chuyến đi một mình gọn nhẹ đến nhóm bạn đông người cần chia tiền rõ ràng.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {travelerTypes.map((item, idx) => (
          <ScrollReveal key={item.id} delayMs={idx * 60} className="h-full">
            <div className="h-full rounded-[24px] border border-border-subtle bg-surface/70 p-6 flex flex-col justify-between gap-6 hover:bg-white hover:shadow-sm transition-all duration-200">
            <div className="space-y-4">
              <span
                className={cn(
                  'inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold',
                  BADGE_CONTRAST[item.id] ?? cn(item.accentBg, item.accentText)
                )}
              >
                {item.badge}
              </span>

              <div className="space-y-1.5">
                <h3 className="text-lg font-extrabold text-ink-primary leading-snug text-balance">{item.title}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed text-pretty">{item.subtitle}</p>
              </div>

              <ul className="space-y-2.5 pt-1">
                {item.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-ink-primary">
                    <Check className="mt-0.5 w-4 h-4 text-secondary-hover stroke-[2.5] shrink-0" aria-hidden="true" />
                    <span className="leading-snug">{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to={primaryStartRoute}
              state={primaryStartState}
              className="inline-flex items-center min-h-[44px] text-xs font-bold text-ink-primary hover:text-primary-hover transition-colors w-fit"
            >
              Thử tạo lịch trình →
            </Link>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
