// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as platform from '../mock/platform';

/** GET /notifications */
export function listNotifications(): Promise<T.Notification[]> {
  return call(
    () => platform.listNotifications(),
    () => req<T.Notification[]>('GET', `/notifications`),
  );
}

/** GET /notifications/unread-count */
export function getUnreadCount(): Promise<number> {
  return call(
    () => platform.unreadCount(),
    () => req<number>('GET', `/notifications/unread-count`),
  );
}

/** PATCH /notifications/${id} */
export function markNotificationRead(id: T.ID, read = true): Promise<T.Notification> {
  return call(
    () => platform.markNotificationRead(id, read),
    () => req<T.Notification>('PATCH', `/notifications/${id}`, { read }),
  );
}

/** POST /notifications/read-all */
export function markAllNotificationsRead(): Promise<{ updated: number }> {
  return call(
    () => platform.markAllNotificationsRead(),
    () => req<{ updated: number }>('POST', `/notifications/read-all`),
  );
}
