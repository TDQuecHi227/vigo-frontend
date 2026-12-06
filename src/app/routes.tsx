import { lazy, Suspense } from 'react';
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Outlet,
  Route,
  Routes,
  useSearchParams,
} from 'react-router-dom';
import { PublicLayout } from '@/layouts/PublicLayout';
import { AppHeaderLayout } from '@/layouts/AppHeaderLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import LandingPage from '@/features/marketing/pages/LandingPage';
import { TermsPage, PrivacyPage, SupportPage } from '@/features/marketing/pages/LegalPages';
import DashboardPage from '@/features/dashboard/pages/DashboardPage';
import TripPlannerPage from '@/features/trip-planner/pages/TripPlannerPage';
import TripInvitationPage from '@/features/trip/pages/TripInvitationPage';
import { AuthWelcome } from '@/features/auth/components/AuthWelcome';

// Lazy-loaded auth modal components & preview pages
const LoginModal = lazy(() =>
  import('@/features/auth/components/LoginModal').then((module) => ({
    default: module.LoginModal,
  }))
);
const RegisterModal = lazy(() =>
  import('@/features/auth/components/RegisterModal').then((module) => ({
    default: module.RegisterModal,
  }))
);
const ForgotPasswordModal = lazy(() =>
  import('@/features/auth/components/ForgotPasswordModal').then((module) => ({
    default: module.ForgotPasswordModal,
  }))
);
const ResetPasswordModal = lazy(() =>
  import('@/features/auth/components/ResetPasswordModal').then((module) => ({
    default: module.ResetPasswordModal,
  }))
);
const PasswordResetSuccess = lazy(() =>
  import('@/features/auth/components/PasswordResetSuccess').then((module) => ({
    default: module.PasswordResetSuccess,
  }))
);
const VerifyEmailModal = lazy(() =>
  import('@/features/auth/components/VerifyEmailModal').then((module) => ({
    default: module.VerifyEmailModal,
  }))
);
const GoogleCallbackPage = lazy(() =>
  import('@/features/auth/components/GoogleCallbackPage').then((module) => ({
    default: module.GoogleCallbackPage,
  }))
);
const TemplateLibraryPage = lazy(() => import('@/features/templates/pages/TemplateLibraryPage'));
const TemplateDetailPage = lazy(() => import('@/features/templates/pages/TemplateDetailPage'));
const ProfilePage = lazy(() => import('@/features/auth/pages/ProfilePage'));
const NotificationsPage = lazy(() => import('@/features/notifications/pages/NotificationsPage'));
const DesignSystemPreview = lazy(() => import('@/pages/DesignSystemPreview'));

function AuthQueryModal() {
  const [params] = useSearchParams();
  if (params.get('auth') === 'login') return <LoginModal />;
  if (params.get('auth') === 'register') return <RegisterModal />;
  return null;
}

function PublicMarketingView() {
  return (
    <>
      <LandingPage />
      <Outlet />
    </>
  );
}

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      className="fixed inset-0 z-50 grid place-items-center bg-canvas-bg text-sm text-text-secondary"
    >
      Đang chuẩn bị hành trình của bạn…
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        {/* Public Marketing & Auth Modal Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/" element={<PublicMarketingView />}>
            <Route index element={<AuthQueryModal />} />
            <Route path="login" element={<LoginModal />} />
            <Route path="register" element={<RegisterModal />} />
            <Route
              path="forgot-password"
              element={<Navigate to="/forgot-password/step-1" replace />}
            />
            <Route path="forgot-password/step-1" element={<ForgotPasswordModal />} />
            <Route path="forgot-password/step-2" element={<ResetPasswordModal />} />
            <Route path="forgot-password/step-3" element={<PasswordResetSuccess />} />
            <Route path="reset-password" element={<ResetPasswordModal />} />
            <Route path="verify-email" element={<VerifyEmailModal />} />
          </Route>
        </Route>

        {/* Dedicated Auth Welcome View */}
        <Route path="/auth-welcome" element={<AuthWelcome />}>
          <Route index element={<AuthQueryModal />} />
        </Route>

        {/* Google OAuth2 Callback */}
        <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />

        <Route element={<AppHeaderLayout />}>
          <Route path="/templates" element={<TemplateLibraryPage />} />
          <Route path="/templates/:templateId" element={<TemplateDetailPage />} />
        </Route>

        {/* Protected App & Trip Routes (Requires Login) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppHeaderLayout />}>
            <Route path="/home" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/dashboard" element={<Navigate to="/home" replace />} />
          </Route>
          {/* Trip Planner 3-Column Master Workspace has its own specialized header */}
          <Route path="/trips/:tripId" element={<TripPlannerPage />} />
        </Route>

        {/* Standalone Trip Invitation Landing Page */}
        <Route path="/join-trip" element={<TripInvitationPage />} />
        <Route path="/invitations/:invitationCode" element={<TripInvitationPage />} />

        {/* Design System Preview */}
        <Route path="/design-system" element={<DesignSystemPreview />} />

        {/* 404 Catch All */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

// Router object compatibility (createBrowserRouter)
export const router = createBrowserRouter(
  createRoutesFromElements(
    <Route
      element={
        <Suspense fallback={<RouteLoadingFallback />}>
          <Outlet />
        </Suspense>
      }
    >
      {/* Public Marketing & Auth Modal Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/" element={<PublicMarketingView />}>
          <Route index element={<AuthQueryModal />} />
          <Route path="login" element={<LoginModal />} />
          <Route path="register" element={<RegisterModal />} />
          <Route
            path="forgot-password"
            element={<Navigate to="/forgot-password/step-1" replace />}
          />
          <Route path="forgot-password/step-1" element={<ForgotPasswordModal />} />
          <Route path="forgot-password/step-2" element={<ResetPasswordModal />} />
          <Route path="forgot-password/step-3" element={<PasswordResetSuccess />} />
          <Route path="reset-password" element={<ResetPasswordModal />} />
          <Route path="verify-email" element={<VerifyEmailModal />} />
        </Route>
      </Route>

      {/* Dedicated Auth Welcome View */}
      <Route path="/auth-welcome" element={<AuthWelcome />}>
        <Route index element={<AuthQueryModal />} />
      </Route>

      {/* Google OAuth2 Callback */}
      <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />

      {/* Protected App & Trip Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppHeaderLayout />}>
          <Route path="/home" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/dashboard" element={<Navigate to="/home" replace />} />
        </Route>
        {/* Trip Planner 3-Column Master Workspace */}
        <Route path="/trips/:tripId" element={<TripPlannerPage />} />
      </Route>

      {/* Standalone Trip Invitation Landing Page */}
      <Route path="/join-trip" element={<TripInvitationPage />} />
      <Route path="/invitations/:invitationCode" element={<TripInvitationPage />} />

      {/* Design System Preview */}
      <Route path="/design-system" element={<DesignSystemPreview />} />

      {/* 404 Catch All */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  )
);
