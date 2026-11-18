import { CourseActivityType, ProgressState } from '@edtech/shared';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface ActivityRow {
  type: CourseActivityType;
  sourceId: string;
  occurredAt: Date;
  userId: string;
  fullName: string;
  lessonId: string | null;
  lessonTitle: string | null;
  sessionId: string | null;
  sessionTitle: string | null;
}

/** Query code of the activity module. */
@Injectable()
export class ActivityRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * Events of a course, newest first: enrollments, completed lessons and joined live sessions.
   * Events at the same moment are ordered by type, then by source row id, so pages never overlap.
   */
  findEvents(courseId: string, offset: number, limit: number): Promise<ActivityRow[]> {
    return this.dataSource.query(
      `SELECT ev.type, ev.source_id AS "sourceId", ev.occurred_at AS "occurredAt",
              u.id AS "userId", u.full_name AS "fullName",
              l.id AS "lessonId", l.title AS "lessonTitle",
              s.id AS "sessionId", s.title AS "sessionTitle"
       FROM (
         SELECT '${CourseActivityType.Enrolled}' AS type, e.id AS source_id,
                e.enrolled_at AS occurred_at, e.user_id, NULL::uuid AS lesson_id,
                NULL::uuid AS session_id
         FROM enrollments e
         WHERE e.course_id = $1
         UNION ALL
         SELECT '${CourseActivityType.LessonCompleted}', p.id, p.completed_at, e.user_id,
                p.lesson_id, NULL
         FROM lesson_progress p
         JOIN enrollments e ON e.id = p.enrollment_id
         WHERE e.course_id = $1 AND p.state = '${ProgressState.Completed}'
           AND p.completed_at IS NOT NULL
         UNION ALL
         SELECT '${CourseActivityType.SessionJoined}', a.id, a.joined_at, a.user_id, NULL,
                a.session_id
         FROM attendances a
         JOIN live_sessions ls ON ls.id = a.session_id
         WHERE ls.course_id = $1
       ) ev
       JOIN users u ON u.id = ev.user_id
       LEFT JOIN lessons l ON l.id = ev.lesson_id
       LEFT JOIN live_sessions s ON s.id = ev.session_id
       ORDER BY ev.occurred_at DESC, ev.type ASC, ev.source_id ASC
       LIMIT $2 OFFSET $3`,
      [courseId, limit, offset],
    );
  }
}
