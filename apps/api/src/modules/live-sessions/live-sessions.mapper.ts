import { type LiveSessionDto } from '@edtech/shared';

import { type LiveSessionEntity } from './entities/live-session.entity';
import { type SessionAttendance } from './live-sessions.repository';

export function toLiveSessionDto(
  session: LiveSessionEntity,
  attendance: SessionAttendance,
): LiveSessionDto {
  return {
    id: session.id,
    courseId: session.courseId,
    title: session.title,
    startsAt: session.startsAt.toISOString(),
    endsAt: session.endsAt.toISOString(),
    status: session.status,
    attended: attendance.attended,
    attendeeCount: attendance.attendeeCount,
  };
}
