import {
  API_ROUTES,
  type CourseStudentDto,
  type CourseStudentListQuery,
  type Paginated,
} from '@edtech/shared';
import { useQuery } from '@tanstack/react-query';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

export function useCourseStudents(courseId: string | undefined, query: CourseStudentListQuery) {
  return useQuery({
    queryKey: queryKeys.roster.students(courseId ?? '', query),
    queryFn: ({ signal }) =>
      apiClient.get<Paginated<CourseStudentDto>>(API_ROUTES.courses.students(courseId ?? ''), {
        query: { ...query },
        signal,
      }),
    enabled: Boolean(courseId),
  });
}
