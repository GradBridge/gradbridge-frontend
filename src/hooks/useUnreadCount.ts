import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { useAuth } from './useAuth';

/** Unread notification count for the logged-in user (0 for visitors). Shared by the bell and the sidebar. */
export function useUnreadCount(): number {
  const { isAuthenticated, user } = useAuth();
  const q = useQuery({
    queryKey: [...qk.notifications.unread, user?.id],
    queryFn: () => notificationsApi.getUnreadCount(),
    enabled: isAuthenticated,
  });
  return isAuthenticated ? (q.data ?? 0) : 0;
}
