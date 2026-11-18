import { type CourseReportDto } from '@edtech/shared';

import { type CourseEntity } from '../catalog/entities/course.entity';
import { type EnrollmentStatsRow, type SessionAttendanceRow } from './reports.repository';

export function toCourseReportDto(
  course: Pick<CourseEntity, 'id' | 'title'>,
  stats: EnrollmentStatsRow,
  sessions: SessionAttendanceRow[],
): CourseReportDto {
  return {
    courseId: course.id,
    courseTitle: course.title,
    enrolledCount: Number(stats.enrolledCount),
    completedCount: Number(stats.completedCount),
    averageProgress: Number(stats.averageProgress),
    liveSessions: sessions.map((s) => ({
      sessionId: s.sessionId,
      title: s.title,
      startsAt: new Date(s.startsAt).toISOString(),
      endsAt: new Date(s.endsAt).toISOString(),
      status: s.status,
      attendeeCount: Number(s.attendeeCount),
      attendanceRate: Number(s.attendanceRate),
    })),
  };
}
