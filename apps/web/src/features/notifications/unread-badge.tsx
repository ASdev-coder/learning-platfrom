import { useEffect } from 'react';
import { toast } from 'sonner';

import { useNotificationUpdates, useUnreadCount } from '@/features/notifications/api';
import { notificationText } from '@/features/notifications/notification-text';

/**
 * Unread counter of the "Notifications" navigation item. Mounted on every page of a student,
 * so it also runs the polling for new notifications and announces them with a toast.
 */
export function UnreadBadge() {
  const unread = useUnreadCount();
  const updates = useNotificationUpdates();

  useEffect(() => {
    for (const notification of updates.data ?? []) {
      toast(notificationText(notification), { id: `notification-${notification.id}` });
    }
  }, [updates.data, updates.dataUpdatedAt]);

  const count = unread.data?.count ?? 0;
  if (count === 0) return null;
  return (
    <span
      className="bg-primary text-primary-foreground ml-auto min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-semibold tabular-nums"
      aria-label={`${count} unread`}
    >
      {count}
    </span>
  );
}
