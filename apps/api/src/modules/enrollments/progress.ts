import { COMPLETION_THRESHOLD, type CourseProgressDto, EnrollmentStatus } from '@edtech/shared';

/** Domain rule: course progress is the share of completed lessons among all lessons of the course. */
export function calculateProgress(
  completedLessons: number,
  totalLessons: number,
): CourseProgressDto {
  const completed = Math.min(completedLessons, totalLessons);
  const ratio = totalLessons > 0 ? completed / totalLessons : 0;
  return {
    completedLessons: completed,
    totalLessons,
    ratio,
    percent: Math.round(ratio * 100),
  };
}

/** Domain rule: an enrollment is completed once progress reaches `COMPLETION_THRESHOLD`. */
export function isCourseCompleted(progress: CourseProgressDto): boolean {
  return progress.totalLessons > 0 && progress.ratio >= COMPLETION_THRESHOLD;
}

export function resolveEnrollmentStatus(progress: CourseProgressDto): EnrollmentStatus {
  return isCourseCompleted(progress) ? EnrollmentStatus.Completed : EnrollmentStatus.Active;
}
