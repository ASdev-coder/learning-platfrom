import {
  type CourseStudentSort,
  EnrollmentStatus,
  ProgressState,
  type StudentLessonDto,
} from '@edtech/shared';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface StudentRow {
  userId: string;
  fullName: string;
  email: string;
  status: EnrollmentStatus;
  enrolledAt: Date;
  completedLessons: number;
  totalLessons: number;
  attendedSessions: number;
  /** `completedAt` comes back from `json_agg` as a timestamp string. */
  lessons: StudentLessonDto[];
  /** Matching students on all pages. */
  total: number;
}

export interface StudentPageRequest {
  q?: string;
  sort: CourseStudentSort;
  page: number;
  pageSize: number;
}

/** `sort` field -> SQL expression; `fullName` compares by code point. */
const ORDER_BY: Record<string, string> = {
  progress: 'completed_lessons',
  fullName: 'full_name COLLATE "C"',
  enrolledAt: 'enrolled_at',
};

/** Not cancelled enrollments of the course, optionally matching `$2` in name or email. */
const MATCHING = `e.course_id = $1 AND e.status <> '${EnrollmentStatus.Cancelled}'
  AND ($2::text IS NULL OR strpos(lower(u.full_name), $2) > 0 OR strpos(lower(u.email), $2) > 0)`;

/** Query code of the roster module. */
@Injectable()
export class RosterRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * One page of students with their lesson states and attendance, in a single query.
   * Ties are broken by user id so pages never overlap.
   */
  findPage(courseId: string, request: StudentPageRequest): Promise<StudentRow[]> {
    const descending = request.sort.startsWith('-');
    const field = descending ? request.sort.slice(1) : request.sort;
    const direction = descending ? 'DESC' : 'ASC';
    return this.dataSource.query(
      `WITH course_lessons AS (
         SELECT l.id, l.title, ROW_NUMBER() OVER (ORDER BY m.position, l.position) AS rn
         FROM lessons l
         JOIN modules m ON m.id = l.module_id
         WHERE m.course_id = $1
       ),
       students AS (
         SELECT u.id AS user_id, u.full_name, u.email, e.status, e.enrolled_at,
                COUNT(cl.id) FILTER (WHERE p.state = '${ProgressState.Completed}')::int AS completed_lessons,
                COUNT(cl.id)::int AS total_lessons,
                COALESCE(
                  json_agg(
                    json_build_object(
                      'lessonId', cl.id,
                      'title', cl.title,
                      'state', COALESCE(p.state, '${ProgressState.NotStarted}'),
                      'completedAt', p.completed_at
                    ) ORDER BY cl.rn
                  ) FILTER (WHERE cl.id IS NOT NULL),
                  '[]'
                ) AS lessons,
                (SELECT COUNT(*)
                   FROM attendances a
                   JOIN live_sessions s ON s.id = a.session_id
                  WHERE s.course_id = e.course_id AND a.user_id = e.user_id)::int AS attended_sessions
         FROM enrollments e
         JOIN users u ON u.id = e.user_id
         LEFT JOIN course_lessons cl ON TRUE
         LEFT JOIN lesson_progress p ON p.enrollment_id = e.id AND p.lesson_id = cl.id
         WHERE ${MATCHING}
         GROUP BY e.id, u.id
       )
       SELECT user_id AS "userId", full_name AS "fullName", email, status, enrolled_at AS "enrolledAt",
              completed_lessons AS "completedLessons", total_lessons AS "totalLessons",
              attended_sessions AS "attendedSessions", lessons,
              COUNT(*) OVER ()::int AS total
       FROM students
       ORDER BY ${ORDER_BY[field]} ${direction}, user_id ASC
       LIMIT $3 OFFSET $4`,
      [
        courseId,
        request.q?.toLowerCase() ?? null,
        request.pageSize,
        (request.page - 1) * request.pageSize,
      ],
    );
  }

  /** Total for a page past the end, where no row carries it. */
  async countStudents(courseId: string, q?: string): Promise<number> {
    const [row] = (await this.dataSource.query(
      `SELECT COUNT(*)::int AS total FROM enrollments e JOIN users u ON u.id = e.user_id
       WHERE ${MATCHING}`,
      [courseId, q?.toLowerCase() ?? null],
    )) as { total: number }[];
    return row?.total ?? 0;
  }
}
