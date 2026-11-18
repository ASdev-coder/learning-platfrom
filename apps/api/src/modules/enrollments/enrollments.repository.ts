import { ProgressState } from '@edtech/shared';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager, type SelectQueryBuilder } from 'typeorm';

import { pageOffset, type PageRequest } from '../../common/pagination/paginate';
import { LessonEntity } from '../catalog/entities/lesson.entity';
import { LessonProgressEntity } from '../learning/entities/lesson-progress.entity';
import { EnrollmentEntity } from './entities/enrollment.entity';

export interface EnrollmentWithCounts {
  enrollment: EnrollmentEntity;
  completedLessons: number;
  totalLessons: number;
  completedLessonIds: string[];
}

/** Query-builder code of the enrollments module. */
@Injectable()
export class EnrollmentsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  private repo(manager: EntityManager = this.dataSource.manager) {
    return manager.getRepository(EnrollmentEntity);
  }

  findByUserAndCourse(
    userId: string,
    courseId: string,
    manager?: EntityManager,
  ): Promise<EnrollmentEntity | null> {
    return this.repo(manager).findOneBy({ userId, courseId });
  }

  /** `INSERT ... ON CONFLICT DO NOTHING`: safe against concurrent enrollments of the same user. */
  async createIfAbsent(
    userId: string,
    courseId: string,
  ): Promise<{ enrollment: EnrollmentEntity; created: boolean }> {
    const result = await this.repo()
      .createQueryBuilder()
      .insert()
      .into(EnrollmentEntity)
      .values({ userId, courseId })
      .orIgnore()
      .returning(['id'])
      .execute();
    const created = Array.isArray(result.raw) && result.raw.length > 0;
    const enrollment = await this.findByUserAndCourse(userId, courseId);
    if (!enrollment) throw new Error('Enrollment disappeared right after insert');
    return { enrollment, created };
  }

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  save(enrollment: EnrollmentEntity, manager?: EntityManager): Promise<EnrollmentEntity> {
    return this.repo(manager).save(enrollment);
  }

  /** Row lock that serialises concurrent progress updates of one enrollment. */
  findByIdForUpdate(id: string, manager: EntityManager): Promise<EnrollmentEntity | null> {
    return this.repo(manager)
      .createQueryBuilder('enrollment')
      .setLock('pessimistic_write')
      .where('enrollment.id = :id', { id })
      .getOne();
  }

  async findWithCounts(id: string, manager?: EntityManager): Promise<EnrollmentWithCounts | null> {
    const qb = this.withCounts(this.repo(manager).createQueryBuilder('enrollment')).where(
      'enrollment.id = :id',
      { id },
    );
    const [row] = await this.toRows(qb);
    return row ?? null;
  }

  async findPageForUser(
    userId: string,
    page: PageRequest,
    direction: 'ASC' | 'DESC',
  ): Promise<[EnrollmentWithCounts[], number]> {
    const base = this.repo().createQueryBuilder('enrollment').where('enrollment.userId = :userId', {
      userId,
    });
    const total = await base.clone().getCount();
    const qb = this.withCounts(base)
      .orderBy('enrollment.enrolledAt', direction)
      .addOrderBy('enrollment.id', 'ASC')
      .offset(pageOffset(page))
      .limit(page.pageSize);
    return [await this.toRows(qb), total];
  }

  private withCounts(
    qb: SelectQueryBuilder<EnrollmentEntity>,
  ): SelectQueryBuilder<EnrollmentEntity> {
    return qb
      .innerJoinAndSelect('enrollment.course', 'course')
      .addSelect(
        (sub) =>
          sub
            .select('COUNT(lesson.id)::int')
            .from(LessonEntity, 'lesson')
            .innerJoin('lesson.module', 'module')
            .where('module.courseId = enrollment.courseId'),
        'total_lessons',
      )
      .addSelect(
        (sub) =>
          sub
            .select('COUNT(progress.id)::int')
            .from(LessonProgressEntity, 'progress')
            .where('progress.enrollmentId = enrollment.id')
            .andWhere('progress.state = :completedState', {
              completedState: ProgressState.Completed,
            }),
        'completed_lessons',
      )
      .addSelect(
        (sub) =>
          sub
            .select(`COALESCE(array_agg(progress.lessonId), '{}')`)
            .from(LessonProgressEntity, 'progress')
            .where('progress.enrollmentId = enrollment.id')
            .andWhere('progress.state = :completedState', {
              completedState: ProgressState.Completed,
            }),
        'completed_lesson_ids',
      );
  }

  private async toRows(qb: SelectQueryBuilder<EnrollmentEntity>): Promise<EnrollmentWithCounts[]> {
    const { entities, raw } = await qb.getRawAndEntities<{
      enrollment_id: string;
      total_lessons: number;
      completed_lessons: number;
      completed_lesson_ids: string[] | null;
    }>();
    const byId = new Map(raw.map((r) => [r.enrollment_id, r]));
    return entities.map((enrollment) => {
      const counts = byId.get(enrollment.id);
      return {
        enrollment,
        totalLessons: Number(counts?.total_lessons ?? 0),
        completedLessons: Number(counts?.completed_lessons ?? 0),
        completedLessonIds: counts?.completed_lesson_ids ?? [],
      };
    });
  }
}
