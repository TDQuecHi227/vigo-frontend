import { useMemo, useState } from 'react';
import { DashboardHeader } from '../components/DashboardHeader';
import { OngoingTripPhotosStrip } from '../components/OngoingTripPhotosStrip';
import { RecentTripsFeed } from '../components/RecentTripsFeed';
import { JourneyStatsBanner } from '../components/JourneyStatsBanner';
import { ActiveTripItineraryPreview } from '../components/ActiveTripItineraryPreview';
import { ActiveTripFinanceCard } from '../components/ActiveTripFinanceCard';
import { useTrips } from '@/features/trip/hooks/useTrips';
import { useDashboardShell } from '@/layouts/dashboardShellContext';

export default function DashboardPage() {
  const shell = useDashboardShell();
  const [searchQuery, setSearchQuery] = useState('');
  const [nowTs] = useState(() => Date.now());

  const { data } = useTrips();
  const trips = useMemo(() => shell?.trips ?? data?.content ?? [], [shell?.trips, data?.content]);

  const activeTrip = useMemo(() => {
    if (shell) return shell.activeTrip;
    const upcoming = trips
      .filter((t) => !t.endDate || new Date(t.endDate).getTime() >= nowTs)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    return upcoming[0] ?? trips[0] ?? null;
  }, [shell, trips, nowTs]);

  return (
    <div className="space-y-6">
      <DashboardHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onClearSearch={() => setSearchQuery('')}
        onOpenMobileSidebar={() => shell?.openMobileSidebar()}
        onOpenCreateModal={() => shell?.openCreateModal(null)}
      />

      <main id="main-content" className="space-y-6">
        {/* Top Row: Stories + Upcoming Trips (left 560px) | Vietnam Map (right) */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,560px)_1fr] gap-6 xl:gap-[30px] items-start">
          <div className="space-y-4 min-w-0">
            <OngoingTripPhotosStrip trips={trips} />

            <RecentTripsFeed
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
            />
          </div>

          <aside className="min-w-0">
            <JourneyStatsBanner trips={trips} />
          </aside>
        </div>

        {/* Bottom Row: Wider Itinerary Preview (left) | Compact Trip Finance Summary (right 350px) */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_350px] gap-6 xl:gap-[30px] items-start">
          <div className="min-w-0">
            <ActiveTripItineraryPreview trip={activeTrip} />
          </div>

          <aside className="min-w-0">
            <ActiveTripFinanceCard
              key={activeTrip?.id ?? 'none'}
              trip={activeTrip}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
