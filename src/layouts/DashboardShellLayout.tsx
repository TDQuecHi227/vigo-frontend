import { useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { getTripTimeBucket } from '@/features/dashboard/utils/tripTimeBucket';
import { CreateTripModal } from '@/features/trip/components/CreateTripModal';
import { useTrips } from '@/features/trip/hooks/useTrips';
import type { TripResponse } from '@/features/trip/types/trip.types';
import {
  sampleDestinations,
  type DestinationSample,
} from '@/features/marketing/data/landingMockData';
import { AppHeaderLayout } from './AppHeaderLayout';
import {
  DashboardShellContext,
  type DashboardShellContextValue,
} from './dashboardShellContext';

export function DashboardShellLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [prefillSample, setPrefillSample] = useState<DestinationSample | null>(() => {
    const templateParam = searchParams.get('template');
    return templateParam
      ? sampleDestinations.find((d) => d.id === templateParam) ?? null
      : null;
  });
  const [isCreateOpen, setIsCreateOpen] = useState(() => Boolean(prefillSample));
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [nowTs] = useState(() => Date.now());

  const { data } = useTrips();
  const trips = useMemo(() => (isAuthenticated ? data?.content || [] : []), [isAuthenticated, data?.content]);

  const activeTrip = useMemo(() => {
    if (selectedTripId) {
      const matched = trips.find((t) => t.id === selectedTripId);
      if (matched) return matched;
    }
    const upcoming = trips
      .map((t) => ({ trip: t, ...getTripTimeBucket(t, nowTs) }))
      .filter((item) => item.status !== 'completed')
      .sort((a, b) => a.startTs - b.startTs)
      .map((item) => item.trip);
    return upcoming[0] ?? trips[0] ?? null;
  }, [trips, selectedTripId, nowTs]);

  if (!isAuthenticated) {
    return <AppHeaderLayout />;
  }

  const isHomeRoute = location.pathname === '/home';

  const handleOpenCreateModal = (sample?: DestinationSample | null) => {
    setPrefillSample(sample ?? null);
    setIsCreateOpen(true);
  };

  const handleCloseCreate = () => {
    setIsCreateOpen(false);
    setPrefillSample(null);
    if (searchParams.has('template')) {
      const next = new URLSearchParams(searchParams);
      next.delete('template');
      setSearchParams(next, { replace: true });
    }
  };

  const handleSelectTrip = (trip: TripResponse) => {
    setSelectedTripId(trip.id);
  };

  const contextValue: DashboardShellContextValue = {
    trips,
    activeTrip,
    selectedTripId,
    setSelectedTripId,
    openCreateModal: handleOpenCreateModal,
    openMobileSidebar: () => setIsMobileSidebarOpen(true),
  };

  return (
    <DashboardShellContext.Provider value={contextValue}>
      <div className="min-h-screen bg-surface text-ink-primary flex">
        <DashboardSidebar
          trips={trips}
          selectedTripId={activeTrip?.id ?? null}
          onSelectTrip={handleSelectTrip}
          onOpenCreateModal={() => handleOpenCreateModal(null)}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        <div className="flex-1 min-w-0 bg-page flex flex-col">
          {/* Mobile Top Bar for sub-pages (Home renders its own DashboardHeader) */}
          {!isHomeRoute && (
            <div className="lg:hidden sticky top-0 z-30 flex items-center gap-3 border-b border-border-subtle bg-card/95 backdrop-blur-md px-4 py-3">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                aria-label="Mở menu điều hướng"
                className="inline-flex size-10 items-center justify-center rounded-full border border-border-default bg-card text-ink-secondary hover:bg-surface hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="text-base font-extrabold tracking-tight text-ink-primary">
                ViGo
              </span>
            </div>
          )}

          <main id="main-content" className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
            <Outlet />
          </main>

          <footer className="border-t border-border-subtle bg-card py-5 px-4 sm:px-6 lg:px-8 text-xs text-ink-secondary">
            <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-ink-primary">ViGo</span>
                <span>• Nền tảng lập kế hoạch du lịch cộng tác</span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                <Link
                  to="/support"
                  className="hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  Hỗ trợ
                </Link>
                <Link
                  to="/terms"
                  className="hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  Điều khoản
                </Link>
                <Link
                  to="/privacy"
                  className="hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  Bảo mật
                </Link>
                <span aria-hidden="true" className="hidden sm:inline text-border-default">
                  |
                </span>
                <span>© 2026 ViGo. Bảo lưu mọi quyền.</span>
              </div>
            </div>
          </footer>
        </div>

        <CreateTripModal
          key={prefillSample?.id ?? 'default'}
          isOpen={isCreateOpen}
          onClose={handleCloseCreate}
          initialName={prefillSample ? `Chuyến đi ${prefillSample.name}` : undefined}
          initialDestination={prefillSample?.name}
        />
      </div>
    </DashboardShellContext.Provider>
  );
}
