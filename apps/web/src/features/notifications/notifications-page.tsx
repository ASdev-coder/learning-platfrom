import { type NotificationDto, NotificationType } from '@edtech/shared';
import { BookOpen, CheckCheck, Loader2, Trophy } from 'lucide-react';
import { Link } from 'react-router';

import { PATHS } from '@/app/paths';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useMarkAllRead, useNotificationFeed, useUnreadCount } from '@/features/notifications/api';
import { notificationText } from '@/features/notifications/notification-text';
import { formatDateTime } from '@/lib/dates';
import { cn } from '@/lib/utils';

const ICON = {
  [NotificationType.Enrolled]: BookOpen,
  [NotificationType.CourseCompleted]: Trophy,
} as const;

function NotificationItem({ notification }: { notification: NotificationDto }) {
  const Icon = ICON[notification.type];
  const unread = notification.readAt === null;
  return (
    <li className="flex items-start gap-4 px-5 py-4">
      <span className="bg-accent text-accent-foreground flex size-9 shrink-0 items-center justify-center rounded-full">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <Link
          to={PATHS.course(notification.courseId)}
          className={cn('hover:text-primary block transition-colors', unread && 'font-semibold')}
        >
          {notificationText(notification)}
        </Link>
        <p className="text-muted-foreground text-xs">{formatDateTime(notification.createdAt)}</p>
      </div>
      {unread && (
        <span className="bg-primary mt-2 size-2 shrink-0 rounded-full" aria-label="Unread" />
      )}
    </li>
  );
}

export default function NotificationsPage() {
  const feed = useNotificationFeed();
  const unread = useUnreadCount();
  const markAllRead = useMarkAllRead();
  const items = feed.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Enrollments and completed courses."
        actions={
          <Button
            variant="outline"
            onClick={() => markAllRead.mutate()}
            disabled={!unread.data?.count || markAllRead.isPending}
          >
            {markAllRead.isPending ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <CheckCheck />
            )}
            Mark all as read
          </Button>
        }
      />
      {feed.isPending ? (
        <LoadingState rows={2} label="Loading notifications…" />
      ) : feed.isError ? (
        <ErrorState error={feed.error} onRetry={() => void feed.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="Enroll in a course and your updates will show up here."
        />
      ) : (
        <>
          <Card className="gap-0 py-0">
            <ul className="divide-y" aria-label="Notifications">
              {items.map((notification) => (
                <NotificationItem key={notification.id} notification={notification} />
              ))}
            </ul>
          </Card>
          {feed.hasNextPage && (
            <div className="mt-6 flex justify-center">
              <Button
                variant="outline"
                onClick={() => void feed.fetchNextPage()}
                disabled={feed.isFetchingNextPage}
              >
                {feed.isFetchingNextPage && <Loader2 className="animate-spin" aria-hidden />}
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
