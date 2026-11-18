import {
  API_ROUTES,
  COMPLETION_THRESHOLD,
  EnrollmentStatus,
  ProgressState,
  type EnrollmentDto,
  type LessonDto,
  type MyCourseEnrollmentDto,
  type Paginated,
  type UpdateProgressRequest,
  type UpdateProgressResponse,
} from '@edtech/shared';
import {
  type QueryClient,
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

export function useLesson(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.lessons.detail(id ?? ''),
    queryFn: ({ signal }) =>
      apiClient.get<LessonDto>(API_ROUTES.lessons.details(id ?? ''), { signal }),
    enabled: Boolean(id),
  });
}

/** Shapes cached under `enrollments`: pages of `GET /me/enrollments` and `GET /me/enrollments/:courseId`. */
type EnrollmentCache = Paginated<EnrollmentDto> | MyCourseEnrollmentDto;

/** Applies `update` to the course's enrollment in every cached `enrollments` query. */
function updateCachedEnrollments(
  queryClient: QueryClient,
  courseId: string,
  update: (enrollment: EnrollmentDto) => EnrollmentDto,
): void {
  queryClient.setQueriesData<EnrollmentCache>({ queryKey: queryKeys.enrollments.all() }, (data) => {
    if (!data) return data;
    if ('items' in data) {
      return {
        ...data,
        items: data.items.map((item) => (item.courseId === courseId ? update(item) : item)),
      };
    }
    return data.enrollment?.courseId === courseId ? { enrollment: update(data.enrollment) } : data;
  });
}

/** Optimistic recalculation of course progress after one lesson changed state. */
export function applyLessonChange(
  enrollment: EnrollmentDto,
  lessonId: string,
  previous: ProgressState | null,
  next: ProgressState,
): EnrollmentDto {
  const delta =
    Number(next === ProgressState.Completed) - Number(previous === ProgressState.Completed);
  if (delta === 0) return enrollment;
  const { totalLessons } = enrollment.progress;
  const completedLessons = Math.min(
    totalLessons,
    Math.max(0, enrollment.progress.completedLessons + delta),
  );
  const ratio = totalLessons > 0 ? completedLessons / totalLessons : 0;
  const status =
    enrollment.status === EnrollmentStatus.Cancelled
      ? enrollment.status
      : ratio >= COMPLETION_THRESHOLD
        ? EnrollmentStatus.Completed
        : EnrollmentStatus.Active;
  return {
    ...enrollment,
    status,
    progress: { completedLessons, totalLessons, ratio, percent: Math.round(ratio * 100) },
    completedLessonIds:
      delta > 0
        ? [...enrollment.completedLessonIds, lessonId]
        : enrollment.completedLessonIds.filter((id) => id !== lessonId),
  };
}

interface ProgressContext {
  previousLesson: LessonDto | undefined;
  previousEnrollments: [readonly unknown[], EnrollmentCache | undefined][];
}

/**
 * `PUT /lessons/:id/progress` with an optimistic update of the lesson and the course progress;
 * invalidates `lesson(id)`, the `mine` pages and the course's enrollment when settled.
 */
export function useUpdateLessonProgress(lessonId: string) {
  const queryClient = useQueryClient();
  const lessonKey = queryKeys.lessons.detail(lessonId);

  return useMutation<UpdateProgressResponse, Error, ProgressState, ProgressContext>({
    mutationFn: (state) => {
      const body: UpdateProgressRequest = { state };
      return apiClient.put<UpdateProgressResponse>(API_ROUTES.lessons.progress(lessonId), body);
    },
    onMutate: async (state) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: lessonKey }),
        queryClient.cancelQueries({ queryKey: queryKeys.enrollments.all() }),
      ]);
      const previousLesson = queryClient.getQueryData<LessonDto>(lessonKey);
      const previousEnrollments = queryClient.getQueriesData<EnrollmentCache>({
        queryKey: queryKeys.enrollments.all(),
      });
      if (previousLesson) {
        queryClient.setQueryData<LessonDto>(lessonKey, { ...previousLesson, progressState: state });
        updateCachedEnrollments(queryClient, previousLesson.courseId, (enrollment) =>
          applyLessonChange(enrollment, lessonId, previousLesson.progressState, state),
        );
      }
      return { previousLesson, previousEnrollments };
    },
    onError: (error, _state, context) => {
      if (context?.previousLesson) queryClient.setQueryData(lessonKey, context.previousLesson);
      for (const [key, data] of context?.previousEnrollments ?? []) {
        queryClient.setQueryData(key, data);
      }
      toast.error(`Could not save progress: ${error.message}`);
    },
    onSuccess: ({ progress, enrollment }) => {
      queryClient.setQueryData<LessonDto>(lessonKey, (lesson) =>
        lesson ? { ...lesson, progressState: progress.state } : lesson,
      );
      updateCachedEnrollments(queryClient, enrollment.courseId, () => enrollment);
      toast.success(
        enrollment.status === EnrollmentStatus.Completed
          ? `Course completed: “${enrollment.course.title}”`
          : `Lesson marked as completed (${enrollment.progress.percent}% of the course)`,
      );
    },
    onSettled: (data, _error, _state, context) => {
      const courseId = data?.enrollment.courseId ?? context?.previousLesson?.courseId;
      const keys: QueryKey[] = [lessonKey, queryKeys.enrollments.pages()];
      if (courseId) keys.push(queryKeys.enrollments.course(courseId));
      return Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
  });
}
