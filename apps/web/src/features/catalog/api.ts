import {
  API_ROUTES,
  type CourseDetailsDto,
  type CourseDto,
  type CourseListQuery,
  type Paginated,
} from '@edtech/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

export function useCourses(query: CourseListQuery) {
  return useQuery({
    queryKey: queryKeys.courses.list(query),
    queryFn: ({ signal }) =>
      apiClient.get<Paginated<CourseDto>>(API_ROUTES.courses.list, { query: { ...query }, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useCourse(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.courses.detail(id ?? ''),
    queryFn: ({ signal }) =>
      apiClient.get<CourseDetailsDto>(API_ROUTES.courses.details(id ?? ''), { signal }),
    enabled: Boolean(id),
  });
}
