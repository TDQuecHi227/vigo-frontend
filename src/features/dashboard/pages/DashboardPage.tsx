import { useMemo, useState } from 'react';
import { DashboardHeader } from '../components/DashboardHeader';
import { OngoingTripPhotosStrip } from '../components/OngoingTripPhotosStrip';
import { RecentTripsFeed } from '../components/RecentTripsFeed';
import { JourneyStatsBanner } from '../components/JourneyStatsBanner';
import { RecommendedTemplates } from '@/features/templates/components/RecommendedTemplates';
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

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,560px)_1fr] gap-6 xl:gap-[30px] items-start">
        {/* Left Primary Column */}
        <div className="space-y-4 min-w-0">
          <OngoingTripPhotosStrip trips={trips} />

          <RecentTripsFeed
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
          />

          <RecommendedTemplates
            destination={activeTrip?.destination}
            layout="list"
            subtitle={
              activeTrip?.destination
                ? `Gợi ý lịch trình liên quan đến ${activeTrip.destination}`
                : undefined
            }
          />
        </div>

        {/* Right Secondary Column: Full Vietnam Journey Map */}
        <aside className="xl:sticky xl:top-6 min-w-0">
          <JourneyStatsBanner trips={trips} />
        </aside>
      </div>
    </div>
  );
}
