import { useState } from 'react';
import { HeroBanner } from '../components/HeroBanner';
import { WorldPassportMap } from '../components/WorldPassportMap';
import { RecentTripsFeed } from '../components/RecentTripsFeed';
import { CommunityGuidesFeed } from '../components/CommunityGuidesFeed';
import { CreateTripModal } from '@/features/trip/components/CreateTripModal';
import { useTrips } from '@/features/trip/hooks/useTrips';

export default function DashboardPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { data } = useTrips();
  const tripsCount = data?.content?.length || 0;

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
      <CommunityGuidesFeed />

      {/* Create Trip Modal */}
      <CreateTripModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />
    </div>
  );
}

