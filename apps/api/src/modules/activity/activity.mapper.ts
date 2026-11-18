import { type CourseActivityDto } from '@edtech/shared';

import { type ActivityRow } from './activity.repository';

export function toCourseActivityDto(row: ActivityRow): CourseActivityDto {
  return {
    id: `${row.type}:${row.sourceId}`,
    type: row.type,
    occurredAt: new Date(row.occurredAt).toISOString(),
    student: { id: row.userId, fullName: row.fullName },
    lesson: row.lessonId ? { id: row.lessonId, title: row.lessonTitle ?? '' } : null,
    session: row.sessionId ? { id: row.sessionId, title: row.sessionTitle ?? '' } : null,
  };
}
