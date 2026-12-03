import { useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Wallet, Users } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { marketingCtaLinkClass } from './marketingStyles';
import type { DestinationSample } from '../data/landingMockData';

interface DestinationPreviewModalProps {
  destination: DestinationSample;
  allDestinations: DestinationSample[];
  onSelectDestination: (dest: DestinationSample) => void;
  onClose: () => void;
  isAuthenticated: boolean;
}

export function DestinationPreviewModal({
  destination,
  allDestinations,
  onSelectDestination,
  onClose,
  isAuthenticated,
}: DestinationPreviewModalProps) {
  const [dayIndex, setDayIndex] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const safeDayIndex = Math.min(dayIndex, destination.days.length - 1);
  const activities = destination.days[safeDayIndex];

  const selectDestination = (dest: DestinationSample) => {
    setDayIndex(0);
    onSelectDestination(dest);
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const count = destination.days.length;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (safeDayIndex + 1) % count;
    else if (e.key === 'ArrowLeft') nextIdx = (safeDayIndex - 1 + count) % count;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = count - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      setDayIndex(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const modalDescription = isAuthenticated
    ? 'Lịch trình gợi ý để bạn tham khảo cho chuyến đi tiếp theo.'
    : 'Lịch trình gợi ý để bạn tham khảo. Đăng ký miễn phí nếu muốn tự xếp chuyến đi cho hội mình.';

  return (
    <Modal
      onClose={onClose}
      maxWidth="lg"
      labelledBy="destination-preview-title"
      title={<span id="destination-preview-title">Lịch trình mẫu: {destination.name}</span>}
      description={modalDescription}
    >
      <div className="space-y-5 text-left">
        <div
          className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-2 -mx-1 px-1"
          role="group"
          aria-label="Chọn điểm đến mẫu"
        >
          {allDestinations.map((dest) => {
            const active = dest.id === destination.id;
            return (
              <button
                key={dest.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectDestination(dest)}
                className={cn(
                  'min-h-[44px] shrink-0 px-3.5 rounded-full text-xs sm:text-sm font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E62] focus-visible:ring-offset-2',
                  active
                    ? 'bg-marketing-cta border-marketing-cta-border text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                )}
              >
                {dest.name}
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2">
          <p className="text-sm font-bold text-slate-900">{destination.tagline}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-700">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Wallet className="h-4 w-4 text-[#2B7A7E]" aria-hidden="true" />
              {destination.budgetEstimate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#2B7A7E]" aria-hidden="true" />
              Phù hợp: {destination.bestFor}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div
            className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1"
            role="tablist"
            aria-label="Chọn ngày"
            onKeyDown={handleTabKeyDown}
          >
            {destination.days.map((_, idx) => (
              <button
                key={idx}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`dest-tab-${idx}`}
                type="button"
                role="tab"
                tabIndex={safeDayIndex === idx ? 0 : -1}
                aria-selected={safeDayIndex === idx}
                aria-controls="dest-tabpanel"
                onClick={() => setDayIndex(idx)}
                className={cn(
                  'min-h-[44px] px-4 rounded-lg text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent focus-visible:ring-offset-1',
                  safeDayIndex === idx
                    ? 'bg-white text-marketing-accent shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                )}
              >
                Ngày {idx + 1}
              </button>
            ))}
          </div>

          <div
            id="dest-tabpanel"
            role="tabpanel"
            aria-labelledby={`dest-tab-${safeDayIndex}`}
          >
            <ol className="space-y-2">
              {activities.map((item, idx) => (
                <li key={`${item.time}-${item.title}`} className="flex flex-wrap sm:flex-nowrap items-start gap-3 rounded-xl border border-slate-200 p-3">
                  <span className="h-7 w-7 rounded-full bg-[#2B7A7E] text-white text-xs font-bold tabular-nums grid place-items-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 leading-snug">{item.title}</p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed text-pretty mt-0.5">{item.note}</p>
                  </div>
                  <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.time}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="sticky bottom-0 -mx-5 sm:-mx-8 -mb-6 sm:-mb-8 px-5 sm:px-8 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6 bg-white/95 backdrop-blur-xs border-t border-slate-100 flex sm:justify-end gap-2.5">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="hidden sm:inline-flex h-12 rounded-full sm:w-auto px-6"
          >
            Đóng
          </Button>
          <Link
            to={
              isAuthenticated
                ? `/home?template=${encodeURIComponent(destination.id)}`
                : `/register?template=${encodeURIComponent(destination.id)}`
            }
            state={isAuthenticated ? undefined : { returnTo: '/' }}
            onClick={onClose}
            className={cn(marketingCtaLinkClass, 'w-full sm:w-auto h-12 px-6 text-sm')}
          >
            <span>{isAuthenticated ? 'Tạo chuyến đi từ gợi ý này' : 'Đăng ký để tự lên lịch'}</span>
            <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Modal>
  );
}
