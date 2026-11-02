import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { AuthWelcome } from '@/features/auth/components/AuthWelcome';

const LoginModal = lazy(() => import('@/features/auth/components/LoginModal').then((module) => ({ default: module.LoginModal })));
const RegisterModal = lazy(() => import('@/features/auth/components/RegisterModal').then((module) => ({ default: module.RegisterModal })));
const ForgotPasswordModal = lazy(() => import('@/features/auth/components/ForgotPasswordModal').then((module) => ({ default: module.ForgotPasswordModal })));
const ResetPasswordModal = lazy(() => import('@/features/auth/components/ResetPasswordModal').then((module) => ({ default: module.ResetPasswordModal })));
const PasswordResetSuccess = lazy(() => import('@/features/auth/components/PasswordResetSuccess').then((module) => ({ default: module.PasswordResetSuccess })));
const VerifyEmailModal = lazy(() => import('@/features/auth/components/VerifyEmailModal').then((module) => ({ default: module.VerifyEmailModal })));
const DesignSystemPreview = lazy(() => import('@/pages/DesignSystemPreview'));

function AuthQueryModal() {
  const [params] = useSearchParams();
  if (params.get('auth') === 'login') return <LoginModal />;
  if (params.get('auth') === 'register') return <RegisterModal />;
  return null;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<div role="status" className="fixed inset-0 z-50 grid place-items-center bg-canvas-bg text-sm text-text-secondary">Đang chuẩn bị hành trình của bạn…</div>}>
      <Routes>
      <Route element={<AuthWelcome />}>
        <Route index element={<AuthQueryModal />} />
        <Route path="login" element={<LoginModal />} />
        <Route path="register" element={<RegisterModal />} />
        <Route path="forgot-password" element={<Navigate to="/forgot-password/step-1" replace />} />
        <Route path="forgot-password/step-1" element={<ForgotPasswordModal />} />
        <Route path="forgot-password/step-2" element={<ResetPasswordModal />} />
        <Route path="forgot-password/step-3" element={<PasswordResetSuccess />} />
        <Route path="reset-password" element={<ResetPasswordModal />} />
        <Route path="verify-email" element={<VerifyEmailModal />} />
        <Route path="dashboard" element={<AuthQueryModal />} />
      </Route>
      <Route path="design-system" element={<DesignSystemPreview />} />
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
