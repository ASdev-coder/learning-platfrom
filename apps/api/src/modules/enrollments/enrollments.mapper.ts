import { type EnrollmentDto } from '@edtech/shared';

import { type EnrollmentWithCounts } from './enrollments.repository';
import { calculateProgress } from './progress';

export function toEnrollmentDto({
  enrollment,
  completedLessons,
  totalLessons,
  completedLessonIds,
}: EnrollmentWithCounts): EnrollmentDto {
  const { course } = enrollment;
  if (!course) throw new Error('Relation "enrollment.course" is not loaded');
  return {
    id: enrollment.id,
    courseId: enrollment.courseId,
    course: { id: course.id, title: course.title, status: course.status },
    status: enrollment.status,
    enrolledAt: enrollment.enrolledAt.toISOString(),
    completedAt: enrollment.completedAt?.toISOString() ?? null,
    progress: calculateProgress(completedLessons, totalLessons),
    completedLessonIds,
  };
}
