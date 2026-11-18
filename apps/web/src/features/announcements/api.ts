import {
  API_ROUTES,
  type AnnouncementDto,
  type CreateAnnouncementRequest,
  type Paginated,
} from '@edtech/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

/** `GET /courses/:id/announcements`, newest first. Students only get the published ones. */
export function useAnnouncements(courseId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.announcements.course(courseId),
    queryFn: ({ signal }) =>
      apiClient.get<Paginated<AnnouncementDto>>(API_ROUTES.courses.announcements(courseId), {
        signal,
      }),
    enabled,
  });
}

export function useCreateAnnouncement(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CreateAnnouncementRequest) =>
      apiClient.post<AnnouncementDto>(API_ROUTES.courses.announcements(courseId), request),
    onSuccess: () => toast.success('Announcement posted'),
    onError: (error) => toast.error(`Could not post the announcement: ${error.message}`),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements.course(courseId) }),
  });
}
