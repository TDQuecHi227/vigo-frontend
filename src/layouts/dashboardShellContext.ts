import { createContext, useContext } from 'react';
import type { TripResponse } from '@/features/trip/types/trip.types';
import type { DestinationSample } from '@/features/marketing/data/landingMockData';

export interface DashboardShellContextValue {
  trips: TripResponse[];
  activeTrip: TripResponse | null;
  selectedTripId: string | null;
  setSelectedTripId: (id: string | null) => void;
  openCreateModal: (sample?: DestinationSample | null) => void;
  openMobileSidebar: () => void;
}

export const DashboardShellContext = createContext<DashboardShellContextValue | null>(null);

export function useDashboardShell() {
  return useContext(DashboardShellContext);
}
