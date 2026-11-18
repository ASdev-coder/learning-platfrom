import { API_ROUTES, COURSE_ACTIVITY_FEED, type CourseActivityPageDto } from '@edtech/shared';
import { useInfiniteQuery } from '@tanstack/react-query';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

/** How often the feed is refreshed while the page is open. */
export const ACTIVITY_REFRESH_MS = 10_000;

/** `GET /courses/:id/activity`, newest first; `fetchNextPage` loads older events. */
export function useCourseActivity(courseId: string | undefined) {
  return useInfiniteQuery({
    queryKey: queryKeys.activity.feed(courseId ?? ''),
    queryFn: ({ pageParam, signal }) =>
      apiClient.get<CourseActivityPageDto>(API_ROUTES.courses.activity(courseId ?? ''), {
        query: { page: pageParam, pageSize: COURSE_ACTIVITY_FEED.defaultPageSize },
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: Boolean(courseId),
    refetchInterval: ACTIVITY_REFRESH_MS,
  });
}
