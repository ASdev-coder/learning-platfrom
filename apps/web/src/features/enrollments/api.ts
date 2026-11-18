import {
  ACCESS,
  API_ROUTES,
  canAccess,
  EnrollmentStatus,
  type EnrollmentDto,
  type MyCourseEnrollmentDto,
  type Paginated,
  type PaginationQuery,
} from '@edtech/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { useCurrentUser } from '@/stores/auth-store';

/** `GET /me/enrollments`. Disabled for roles outside `ACCESS.enrollments.listMine` (403). */
export function useMyEnrollments(query: PaginationQuery) {
  const user = useCurrentUser();
  return useQuery({
    queryKey: queryKeys.enrollments.mine(query),
    queryFn: ({ signal }) =>
      apiClient.get<Paginated<EnrollmentDto>>(API_ROUTES.me.enrollments, {
        query: { ...query },
        signal,
      }),
    enabled: canAccess(user?.role, ACCESS.enrollments.listMine),
    placeholderData: keepPreviousData,
  });
}

/** `GET /me/enrollments/:courseId`. Disabled for roles outside `ACCESS.enrollments.viewMine` (403). */
export function useMyCourseEnrollment(courseId: string | undefined) {
  const user = useCurrentUser();
  return useQuery({
    queryKey: queryKeys.enrollments.course(courseId ?? ''),
    queryFn: ({ signal }) =>
      apiClient.get<MyCourseEnrollmentDto>(API_ROUTES.me.courseEnrollment(courseId ?? ''), {
        signal,
      }),
    enabled: Boolean(courseId) && canAccess(user?.role, ACCESS.enrollments.viewMine),
  });
}

/** Current student's non-cancelled enrollment in the course (`undefined` if none or not a student). */
export function useMyEnrollmentForCourse(courseId: string | undefined) {
  const query = useMyCourseEnrollment(courseId);
  const current = query.data?.enrollment;
  const enrollment = current && current.status !== EnrollmentStatus.Cancelled ? current : undefined;
  return { ...query, enrollment };
}

export function useEnroll(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.post<EnrollmentDto>(API_ROUTES.courses.enroll(courseId)),
    onSuccess: (enrollment) => {
      toast.success(`You are enrolled in “${enrollment.course.title}”`);
    },
    onError: (error) => {
      toast.error(`Could not enroll: ${error.message}`);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.enrollments.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.courses.detail(courseId) }),
      ]),
  });
}
