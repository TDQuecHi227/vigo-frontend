import { Calendar, MapPin, MessageSquare, Wallet } from 'lucide-react';

export type MobilePlannerTab = 'itinerary' | 'poll' | 'map' | 'budget';

interface TripMobileBottomNavProps {
  mobileTab: MobilePlannerTab;
  pendingVoteCount: number;
  onSelectTab: (tab: MobilePlannerTab) => void;
}

export function TripMobileBottomNav({
  mobileTab,
  pendingVoteCount,
  onSelectTab,
}: TripMobileBottomNavProps) {
  return (
    <nav
      aria-label="Điều hướng di động"
      className="lg:hidden fixed bottom-0 left-0 right-0 min-h-14 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] bg-white border-t border-slate-200 z-40 grid grid-cols-4 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]"
    >
      <button
        type="button"
        aria-current={mobileTab === 'itinerary' ? 'page' : undefined}
        onClick={() => {
          onSelectTab('itinerary');
          requestAnimationFrame(() => {
            document.getElementById('itinerary-section')?.scrollIntoView({ behavior: 'smooth' });
          });
        }}
        className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
          mobileTab === 'itinerary' ? 'text-primary font-bold' : 'text-slate-500 font-semibold'
        }`}
      >
        {mobileTab === 'itinerary' && (
          <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-primary" aria-hidden="true" />
        )}
        <Calendar className="h-4 w-4" />
        <span>Lịch trình</span>
      </button>

      <button
        type="button"
        aria-current={mobileTab === 'poll' ? 'page' : undefined}
        onClick={() => onSelectTab('poll')}
        className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
          mobileTab === 'poll' ? 'text-primary font-bold' : 'text-slate-500 font-semibold'
        }`}
      >
        {mobileTab === 'poll' && (
          <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-primary" aria-hidden="true" />
        )}
        <div className="relative">
          <MessageSquare className="h-4 w-4" />
          {pendingVoteCount > 0 && (
            <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center">
              {pendingVoteCount}
            </span>
          )}
        </div>
        <span>Thảo luận</span>
      </button>

      <button
        type="button"
        aria-current={mobileTab === 'map' ? 'page' : undefined}
        onClick={() => onSelectTab('map')}
        className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
          mobileTab === 'map' ? 'text-primary font-bold' : 'text-slate-500 font-semibold'
        }`}
      >
        {mobileTab === 'map' && (
          <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-primary" aria-hidden="true" />
        )}
        <MapPin className="h-4 w-4" />
        <span>Bản đồ</span>
      </button>

      <button
        type="button"
        aria-current={mobileTab === 'budget' ? 'page' : undefined}
        onClick={() => {
          onSelectTab('budget');
          requestAnimationFrame(() => {
            document.getElementById('budget-section')?.scrollIntoView({ behavior: 'smooth' });
          });
        }}
        className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
          mobileTab === 'budget' ? 'text-primary font-bold' : 'text-slate-500 font-semibold'
        }`}
      >
        {mobileTab === 'budget' && (
          <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-primary" aria-hidden="true" />
        )}
        <Wallet className="h-4 w-4" />
        <span>Ngân sách</span>
      </button>
    </nav>
  );
}
