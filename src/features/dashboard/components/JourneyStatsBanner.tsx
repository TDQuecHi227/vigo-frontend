import { useMemo, useState } from 'react';
import type { TripResponse } from '@/features/trip/types/trip.types';
import { JourneyVietnamMap, type ProvinceMapPin } from './JourneyVietnamMap';
import {
  formatShortProvinceLabel,
  resolveTripCoordinates,
} from '../utils/vietnamProvinceCoords';
import { getTripTimeBucket } from '../utils/tripTimeBucket';

export interface JourneyStatsBannerProps {
  trips: TripResponse[];
}

export function JourneyStatsBanner({ trips }: JourneyStatsBannerProps) {
  const [nowTs] = useState(() => Date.now());

  const stats = useMemo(() => {
    const bucketed = trips.map((trip) => ({
      trip,
      ...getTripTimeBucket(trip, nowTs),
    }));

    const upcomingTrips = bucketed
      .filter((item) => item.status !== 'completed')
      .sort((a, b) => a.startTs - b.startTs)
      .map((item) => item.trip);

    const completedTrips = bucketed
      .filter((item) => item.status === 'completed')
      .map((item) => item.trip);

    const pinsByKey = new Map<string, ProvinceMapPin>();
    for (const trip of [...upcomingTrips, ...completedTrips]) {
      const rawLabel = trip.destination?.trim() || trip.name?.trim() || '';
      const label = formatShortProvinceLabel(rawLabel) || rawLabel;
      const key = label.toLowerCase();
      if (!key) continue;

      const isCompleted = getTripTimeBucket(trip, nowTs).status === 'completed';
      const existing = pinsByKey.get(key);
      if (existing) {
        existing.trips.push(trip);
        if (!isCompleted) {
          existing.isCompleted = false;
        }
        continue;
      }

      const coords = resolveTripCoordinates(trip);
      if (!coords) continue;

      pinsByKey.set(key, {
        trip,
        trips: [trip],
        coords,
        isCompleted,
        label,
      });
    }
    return Array.from(pinsByKey.values());
  }, [trips, nowTs]);

  return (
    <section
      aria-label="Hành trình của bạn"
      className="rounded-2xl border border-border-subtle bg-card p-4 shadow-sm text-left space-y-3"
    >
      <div>
        <h2 className="text-lg font-bold tracking-tight text-ink-primary">
          Hành trình của bạn
        </h2>
        <p className="mt-0.5 text-xs text-ink-secondary">
          Bản đồ đánh dấu các tỉnh thành bạn đã đi &amp; sắp tới
        </p>
      </div>

      <JourneyVietnamMap pins={stats} />
    </section>
  );
}
