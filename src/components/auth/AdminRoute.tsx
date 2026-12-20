import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { isSystemAdmin } from '@/features/auth/types/auth.types';

/**
 * Route guard for Admin-only pages.
 * Strictly checks `user.systemRole === 'ADMIN'` (never trip-level Organizer role).
 */
export function AdminRoute() {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();
  const notifiedRef = useRef(false);

  const hasAdminAccess = isAuthenticated && isSystemAdmin(user);

  useEffect(() => {
    if (isAuthenticated && !hasAdminAccess && !notifiedRef.current) {
      notifiedRef.current = true;
      toast.warning('Bạn không có quyền truy cập khu vực quản trị.');
    }
  }, [isAuthenticated, hasAdminAccess]);

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!hasAdminAccess) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}
