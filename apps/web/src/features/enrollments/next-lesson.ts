import { type CourseDetailsDto, type EnrollmentDto, type LessonSummaryDto } from '@edtech/shared';

/** Lesson the student continues the course with; the first lesson once every lesson is done. */
export function nextLesson(
  course: CourseDetailsDto,
  enrollment: EnrollmentDto,
): LessonSummaryDto | undefined {
  const lessons = course.modules.flatMap((module) => module.lessons);
  return lessons[enrollment.progress.completedLessons] ?? lessons[0];
}
