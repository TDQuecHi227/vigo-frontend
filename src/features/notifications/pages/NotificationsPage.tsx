import { useState } from 'react';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { NotificationInbox } from '../components/NotificationInbox';

function AccountInbox() {
  const [page, setPage] = useState(0);
  return <NotificationInbox page={page} onPageChange={setPage} />;
}

export default function NotificationsPage() {
  const userId = useAuthStore((state) => state.user?.id);
  return <AccountInbox key={userId} />;
}
