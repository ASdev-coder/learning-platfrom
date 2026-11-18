import { EnrollmentStatus, type LiveSessionStatus, ProgressState } from '@edtech/shared';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { LessonEntity } from '../catalog/entities/lesson.entity';
import { EnrollmentEntity } from '../enrollments/entities/enrollment.entity';
import { LessonProgressEntity } from '../learning/entities/lesson-progress.entity';
import { AttendanceEntity } from '../live-sessions/entities/attendance.entity';
import { LiveSessionEntity } from '../live-sessions/entities/live-session.entity';

export interface EnrollmentStatsRow {
  enrolledCount: number;
  completedCount: number;
  averageProgress: number;
}

export interface SessionAttendanceRow {
  sessionId: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
  status: LiveSessionStatus;
  attendeeCount: number;
  attendanceRate: number;
}

/**
 * Read-model queries for `CourseReportDto`. Every number is an SQL aggregate (no JS maths):
 * one query for enrollment stats, one for per-session attendance.
 * Cancelled enrollments are not counted as enrolled.
 */
@Injectable()
export class ReportsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async enrollmentStats(courseId: string): Promise<EnrollmentStatsRow> {
    const row = await this.dataSource
      .createQueryBuilder()
      .select('COUNT(enrollment.id)::int', 'enrolledCount')
      .addSelect(
        'COUNT(enrollment.id) FILTER (WHERE enrollment.status = :completed)::int',
        'completedCount',
      )
      .addSelect(
        `COALESCE(ROUND(AVG(LEAST(COALESCE(done.count, 0), lessons.total)::numeric
           / NULLIF(lessons.total, 0)), 4), 0)::float`,
        'averageProgress',
      )
      .from(EnrollmentEntity, 'enrollment')
      .leftJoin(
        (sub) =>
          sub
            .select('progress.enrollment_id', 'enrollment_id')
            .addSelect('COUNT(*)', 'count')
            .from(LessonProgressEntity, 'progress')
            .where('progress.state = :progressCompleted')
            .groupBy('progress.enrollment_id'),
        'done',
        'done.enrollment_id = enrollment.id',
      )
      .leftJoin(
        (sub) =>
          sub
            .select('COUNT(lesson.id)', 'total')
            .from(LessonEntity, 'lesson')
            .innerJoin('lesson.module', 'module')
            .where('module.course_id = :courseId'),
        'lessons',
        'TRUE',
      )
      .where('enrollment.course_id = :courseId')
      .andWhere('enrollment.status <> :cancelled')
      .setParameters({
        courseId,
        completed: EnrollmentStatus.Completed,
        cancelled: EnrollmentStatus.Cancelled,
        progressCompleted: ProgressState.Completed,
      })
      .getRawOne<EnrollmentStatsRow>();

    return row ?? { enrolledCount: 0, completedCount: 0, averageProgress: 0 };
  }

  /** Attendance per live session, counting only users enrolled in the course. */
  sessionAttendance(courseId: string): Promise<SessionAttendanceRow[]> {
    return this.dataSource
      .createQueryBuilder()
      .select('session.id', 'sessionId')
      .addSelect('session.title', 'title')
      .addSelect('session.starts_at', 'startsAt')
      .addSelect('session.ends_at', 'endsAt')
      .addSelect('session.status', 'status')
      .addSelect('COUNT(enrollment.id)::int', 'attendeeCount')
      .addSelect(
        'COALESCE(ROUND(COUNT(enrollment.id)::numeric / NULLIF(enrolled.total, 0), 4), 0)::float',
        'attendanceRate',
      )
      .from(LiveSessionEntity, 'session')
      .leftJoin(AttendanceEntity, 'attendance', 'attendance.session_id = session.id')
      .leftJoin(
        EnrollmentEntity,
        'enrollment',
        `enrollment.user_id = attendance.user_id
           AND enrollment.course_id = session.course_id
           AND enrollment.status <> :cancelled`,
      )
      .leftJoin(
        (sub) =>
          sub
            .select('COUNT(e.id)', 'total')
            .from(EnrollmentEntity, 'e')
            .where('e.course_id = :courseId')
            .andWhere('e.status <> :cancelled'),
        'enrolled',
        'TRUE',
      )
      .where('session.course_id = :courseId')
      .groupBy('session.id')
      .addGroupBy('enrolled.total')
      .orderBy('session.starts_at', 'ASC')
      .addOrderBy('session.id', 'ASC')
      .setParameters({ courseId, cancelled: EnrollmentStatus.Cancelled })
      .getRawMany<SessionAttendanceRow>();
  }
}
