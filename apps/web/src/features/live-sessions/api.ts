import {
  API_ROUTES,
  type JoinLiveSessionResponse,
  type LiveSessionDto,
  type Paginated,
  type PaginationQuery,
} from '@edtech/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

const SCHEDULE_REFRESH_MS = 5_000;

export function useLiveSessions(courseId: string | undefined, query: PaginationQuery) {
  return useQuery({
    queryKey: queryKeys.liveSessions.list(courseId ?? '', query),
    queryFn: ({ signal }) =>
      apiClient.get<Paginated<LiveSessionDto>>(API_ROUTES.courses.liveSessions(courseId ?? ''), {
        query: { ...query },
        signal,
      }),
    enabled: Boolean(courseId),
    placeholderData: keepPreviousData,
    // The schedule changes while the page is open: sessions go live, get cancelled or moved.
    refetchInterval: SCHEDULE_REFRESH_MS,
    refetchOnWindowFocus: true,
  });
}

export function useJoinLiveSession(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) =>
      apiClient.post<JoinLiveSessionResponse>(API_ROUTES.liveSessions.join(sessionId)),
    onSuccess: () => {
      toast.success('Attendance recorded');
    },
    onError: (error) => {
      toast.error(`Could not join: ${error.message}`);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.liveSessions.course(courseId) }),
  });
}
