import { endOfDay, parseISO, startOfDay } from 'date-fns';
import type { TripResponse } from '@/features/trip/types/trip.types';

export type TripTimeStatus = 'ongoing' | 'upcoming' | 'completed';

export interface TripTimeBucket {
  status: TripTimeStatus;
  startTs: number;
  endTs: number;
}

/**
 * Classifies a trip into ongoing, upcoming, or completed using local calendar
 * day boundaries (`startOfDay` / `endOfDay`) so all dashboard widgets agree.
 */
export function getTripTimeBucket(trip: TripResponse, nowTs: number): TripTimeBucket {
  try {
    const startTs = trip.startDate
      ? startOfDay(parseISO(trip.startDate)).getTime()
      : Number.POSITIVE_INFINITY;
    const endTs = trip.endDate
      ? endOfDay(parseISO(trip.endDate)).getTime()
      : trip.startDate
        ? endOfDay(parseISO(trip.startDate)).getTime()
        : Number.POSITIVE_INFINITY;

    if (nowTs >= startTs && nowTs <= endTs) {
      return { status: 'ongoing', startTs, endTs };
    }
    if (startTs > nowTs) {
      return { status: 'upcoming', startTs, endTs };
    }
    return { status: 'completed', startTs, endTs };
  } catch {
    return {
      status: 'upcoming',
      startTs: Number.POSITIVE_INFINITY,
      endTs: Number.POSITIVE_INFINITY,
    };
  }
}
