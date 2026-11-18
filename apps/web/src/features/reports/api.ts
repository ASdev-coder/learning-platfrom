import { API_ROUTES, type CourseReportDto } from '@edtech/shared';
import { useQuery } from '@tanstack/react-query';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

export function useCourseReport(courseId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reports.course(courseId ?? ''),
    queryFn: ({ signal }) =>
      apiClient.get<CourseReportDto>(API_ROUTES.courses.report(courseId ?? ''), { signal }),
    enabled: Boolean(courseId),
  });
}
