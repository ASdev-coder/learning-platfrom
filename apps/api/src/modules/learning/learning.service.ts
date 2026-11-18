import {
  EnrollmentStatus,
  type LessonDto,
  NotificationType,
  ProgressState,
  type UpdateProgressResponse,
} from '@edtech/shared';
import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { notFound } from '../../common/http/not-found';
import { type AuthUser } from '../../common/types/auth-user';
import { toLessonDto } from '../catalog/catalog.mapper';
import { CatalogService } from '../catalog/catalog.service';
import { type CourseEntity } from '../catalog/entities/course.entity';
import { type LessonEntity } from '../catalog/entities/lesson.entity';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { calculateProgress } from '../enrollments/progress';
import { NotificationsService } from '../notifications/notifications.service';
import { LessonProgressEntity } from './entities/lesson-progress.entity';
import { toProgressDto } from './learning.mapper';

@Injectable()
export class LearningService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(LessonProgressEntity)
    private readonly progress: Repository<LessonProgressEntity>,
    private readonly catalog: CatalogService,
    private readonly enrollments: EnrollmentsService,
    private readonly notifications: NotificationsService,
  ) {}

  async getLesson(user: AuthUser, lessonId: string): Promise<LessonDto> {
    const { lesson, course } = await this.findLesson(lessonId);
    const enrollment = await this.enrollments.assertContentAccess(user, course, 'Lesson');

    let state: ProgressState | null = null;
    if (enrollment) {
      const progress = await this.progress.findOneBy({ enrollmentId: enrollment.id, lessonId });
      state = progress?.state ?? ProgressState.NotStarted;
    }
    return toLessonDto(lesson, state);
  }

  /**
   * Saves the lesson state, recalculates course progress and completes (or re-opens) the
   * enrollment - all in one transaction, with the enrollment row locked. Completing the course
   * also records a `course_completed` notification in the same transaction.
   */
  async updateProgress(
    user: AuthUser,
    lessonId: string,
    state: ProgressState,
  ): Promise<UpdateProgressResponse> {
    const { course } = await this.findLesson(lessonId);
    const enrollment = await this.enrollments.assertContentAccess(user, course, 'Lesson');
    if (!enrollment) throw notFound('Lesson');

    return this.dataSource.transaction(async (manager) => {
      const locked = await this.enrollments.lockForUpdate(enrollment.id, manager);
      const repo = manager.getRepository(LessonProgressEntity);

      const progress =
        (await repo.findOneBy({ enrollmentId: locked.id, lessonId })) ??
        repo.create({ enrollmentId: locked.id, lessonId, completedAt: null });
      if (state === ProgressState.Completed) {
        if (progress.state !== ProgressState.Completed || !progress.completedAt) {
          progress.completedAt = new Date();
        }
      } else {
        progress.completedAt = null;
      }
      progress.state = state;
      const saved = await repo.save(progress);

      const completedLessons = await repo.countBy({
        enrollmentId: locked.id,
        state: ProgressState.Completed,
      });
      const totalLessons = await this.catalog.countLessons(course.id, manager);
      const wasCompleted = locked.status === EnrollmentStatus.Completed;
      const updated = await this.enrollments.applyProgress(
        locked,
        calculateProgress(completedLessons, totalLessons),
        manager,
      );
      if (!wasCompleted && updated.status === EnrollmentStatus.Completed) {
        await this.notifications.notify(user.id, NotificationType.CourseCompleted, course, manager);
      }

      return {
        progress: toProgressDto(saved),
        enrollment: await this.enrollments.getEnrollmentDto(locked.id, manager),
      };
    });
  }

  private async findLesson(
    lessonId: string,
  ): Promise<{ lesson: LessonEntity; course: CourseEntity }> {
    const lesson = await this.catalog.findLessonWithCourse(lessonId);
    const course = lesson?.module?.course;
    if (!lesson || !course) throw notFound('Lesson');
    return { lesson, course };
  }
}
