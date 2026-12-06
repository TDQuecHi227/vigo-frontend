import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HeroBanner } from '../components/HeroBanner';
import { WorldPassportMap } from '../components/WorldPassportMap';
import { RecentTripsFeed } from '../components/RecentTripsFeed';
import { RecommendedTemplates } from '@/features/templates/components/RecommendedTemplates';
import { CreateTripModal } from '@/features/trip/components/CreateTripModal';
import { useTrips } from '@/features/trip/hooks/useTrips';
import { sampleDestinations } from '@/features/marketing/data/landingMockData';

export default function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [prefillSample, setPrefillSample] = useState(() => {
    const templateParam = searchParams.get('template');
    return templateParam ? sampleDestinations.find((d) => d.id === templateParam) ?? null : null;
  });
  const [isCreateOpen, setIsCreateOpen] = useState(() => Boolean(prefillSample));
  const { data } = useTrips();
  const tripsCount = data?.content?.length || 0;

  const handleCloseCreate = () => {
    setIsCreateOpen(false);
    setPrefillSample(null);
    if (searchParams.has('template')) {
      const next = new URLSearchParams(searchParams);
      next.delete('template');
      setSearchParams(next, { replace: true });
    }
  };

  return (
    <div className="space-y-10 pb-16">
      {/* 1. Hero Promo Banner */}
      <HeroBanner
        onOpenCreateModal={() => setIsCreateOpen(true)}
        totalTripsCount={tripsCount}
      />

      {/* 2. World Passport Travel Tracker */}
      <WorldPassportMap />

      {/* 3. Your Trips (Recent Trips Feed) */}
      <RecentTripsFeed onOpenCreateModal={() => setIsCreateOpen(true)} />

      {/* 4. Community Guides & Templates */}
      <RecommendedTemplates />

      {/* Create Trip Modal */}
      <CreateTripModal
        key={prefillSample?.id ?? 'default'}
        isOpen={isCreateOpen}
        onClose={handleCloseCreate}
        initialName={prefillSample ? `Chuyến đi ${prefillSample.name}` : undefined}
        initialDestination={prefillSample?.name}
      />
    </div>
  );
}

