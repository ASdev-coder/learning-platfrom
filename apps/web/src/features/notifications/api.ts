import {
  ACCESS,
  API_ROUTES,
  canAccess,
  NOTIFICATION_FEED,
  type MarkNotificationsReadRequest,
  type NotificationCursor,
  type NotificationDto,
  type NotificationFeedDto,
  type UnreadCountDto,
} from '@edtech/shared';
import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { useCurrentUser } from '@/stores/auth-store';

/** How often the web asks for new notifications and the unread count. */
export const NOTIFICATIONS_POLL_MS = 20_000;

type Feed = InfiniteData<NotificationFeedDto, NotificationCursor | undefined>;

function useCanSeeNotifications(): boolean {
  const user = useCurrentUser();
  return canAccess(user?.role, ACCESS.notifications.list);
}

/** `GET /me/notifications`, newest first; `fetchNextPage` loads older ones (`before`). */
export function useNotificationFeed() {
  return useInfiniteQuery({
    queryKey: queryKeys.notifications.feed(),
    queryFn: ({ pageParam, signal }) =>
      apiClient.get<NotificationFeedDto>(API_ROUTES.me.notifications, {
        query: { before: pageParam, limit: NOTIFICATION_FEED.defaultLimit },
        signal,
      }),
    initialPageParam: undefined as NotificationCursor | undefined,
    getNextPageParam: (last) => (last.hasMore ? last.items.at(-1)?.cursor : undefined),
    enabled: useCanSeeNotifications(),
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount(),
    queryFn: ({ signal }) =>
      apiClient.get<UnreadCountDto>(API_ROUTES.me.notificationsUnreadCount, { signal }),
    enabled: useCanSeeNotifications(),
    refetchInterval: NOTIFICATIONS_POLL_MS,
  });
}

/** Cursor of the newest notification the web already shows (top of the cached feed). */
function newestCursor(queryClient: QueryClient): NotificationCursor | undefined {
  return queryClient.getQueryData<Feed>(queryKeys.notifications.feed())?.pages[0]?.items[0]?.cursor;
}

function prependToFeed(queryClient: QueryClient, items: NotificationDto[]): void {
  queryClient.setQueryData<Feed>(queryKeys.notifications.feed(), (feed) =>
    feed
      ? {
          ...feed,
          pages: feed.pages.map((page, i) =>
            i === 0 ? { ...page, items: [...items, ...page.items] } : page,
          ),
        }
      : feed,
  );
}

/**
 * Polls `GET /me/notifications?after=<newest>` and puts what is new on top of the cached feed.
 * The data is the list received by the latest poll (empty when nothing changed).
 */
export function useNotificationUpdates() {
  const queryClient = useQueryClient();
  const feed = useNotificationFeed();
  return useQuery({
    queryKey: queryKeys.notifications.updates(),
    queryFn: async ({ signal }) => {
      const after = newestCursor(queryClient);
      if (!after) {
        // Nothing to compare with yet: the feed itself brings the latest page.
        await queryClient.invalidateQueries({ queryKey: queryKeys.notifications.feed() });
        return [];
      }
      const { items } = await apiClient.get<NotificationFeedDto>(API_ROUTES.me.notifications, {
        query: { after },
        signal,
      });
      if (items.length > 0) {
        prependToFeed(queryClient, items);
        void queryClient.invalidateQueries({
          queryKey: queryKeys.notifications.unreadCount(),
        });
      }
      return items;
    },
    enabled: feed.isSuccess,
    refetchInterval: NOTIFICATIONS_POLL_MS,
  });
}

/** Marks everything up to the newest shown notification as read. */
export function useMarkAllRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => {
      const upTo = newestCursor(queryClient);
      if (!upTo) return Promise.resolve<UnreadCountDto>({ count: 0 });
      const body: MarkNotificationsReadRequest = { upTo };
      return apiClient.post<UnreadCountDto>(API_ROUTES.me.notificationsRead, body);
    },
    onSuccess: (unread) => {
      queryClient.setQueryData(queryKeys.notifications.unreadCount(), unread);
    },
    onError: (error) => {
      toast.error(`Could not mark notifications as read: ${error.message}`);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.feed() }),
  });
}
