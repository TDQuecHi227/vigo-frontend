import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PublicLayout } from '@/layouts/PublicLayout';
import { AppHeaderLayout } from '@/layouts/AppHeaderLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import LandingPage from '@/features/marketing/pages/LandingPage';
import DashboardPage from '@/features/dashboard/pages/DashboardPage';
import TripDetailPage from '@/features/trip/pages/TripDetailPage';
import TripInvitationPage from '@/features/trip/pages/TripInvitationPage';

export const router = createBrowserRouter([
  // Public Marketing Routes
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      {
        index: true,
        element: <LandingPage />,
      },
    ],
  },

  // Auth Routes (Ready for partner's login merge)
  {
    path: '/login',
    element: (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center px-4">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
          <img src="/images/vigo-logo.png" alt="ViGo" className="h-8 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">Đăng nhập vào ViGo</h2>
          <p className="text-xs text-slate-500">
            Vui lòng đăng nhập để truy cập tính năng Khám phá & Lập kế hoạch chuyến đi.
          </p>
        </div>
      </div>
    ),
  },

  // Protected App & Trip Routes (Requires Login)
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <AppHeaderLayout />,
        children: [
          {
            path: 'dashboard',
            element: <DashboardPage />,
          },
          {
            path: 'trips/:tripId',
            element: <TripDetailPage />,
          },
        ],
      },
    ],
  },

  // Standalone Trip Invitation Landing Page (Stitch Screens 4 & 5)
  {
    path: 'invitations/:invitationCode',
    element: <TripInvitationPage />,
  },

  // 404 Catch All
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
