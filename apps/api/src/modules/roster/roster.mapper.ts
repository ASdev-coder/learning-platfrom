import { type CourseStudentDto } from '@edtech/shared';

import { type StudentRow } from './roster.repository';

export function toCourseStudentDto(row: StudentRow): CourseStudentDto {
  const ratio = row.totalLessons > 0 ? row.completedLessons / row.totalLessons : 0;
  return {
    userId: row.userId,
    fullName: row.fullName,
    email: row.email,
    status: row.status,
    enrolledAt: new Date(row.enrolledAt).toISOString(),
    progress: {
      completedLessons: row.completedLessons,
      totalLessons: row.totalLessons,
      ratio,
      percent: Math.round(ratio * 100),
    },
    attendedSessions: row.attendedSessions,
    lessons: row.lessons.map((lesson) => ({
      ...lesson,
      completedAt: lesson.completedAt ? new Date(lesson.completedAt).toISOString() : null,
    })),
  };
}
