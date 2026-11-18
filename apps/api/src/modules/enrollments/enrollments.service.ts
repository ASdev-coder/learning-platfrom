import {
  CourseStatus,
  type CourseProgressDto,
  type EnrollmentDto,
  EnrollmentStatus,
  NotificationType,
  type Paginated,
  Role,
} from '@edtech/shared';
import { Injectable } from '@nestjs/common';
import { type EntityManager } from 'typeorm';

import { notFound } from '../../common/http/not-found';
import { parseSort, toPaginated } from '../../common/pagination/paginate';
import { type AuthUser } from '../../common/types/auth-user';
import { CatalogService } from '../catalog/catalog.service';
import { type CourseEntity } from '../catalog/entities/course.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { type EnrollmentListQueryDto } from './dto/enrollment-list-query.dto';
import { type EnrollmentEntity } from './entities/enrollment.entity';
import { toEnrollmentDto } from './enrollments.mapper';
import { EnrollmentsRepository } from './enrollments.repository';
import { calculateProgress, resolveEnrollmentStatus } from './progress';

export interface EnrollResult {
  enrollment: EnrollmentDto;
  /** `true` -> 201 Created, `false` -> 200 OK with the existing enrollment. */
  created: boolean;
}

@Injectable()
export class EnrollmentsService {
  constructor(
    private readonly catalog: CatalogService,
    private readonly repository: EnrollmentsRepository,
    private readonly notifications: NotificationsService,
  ) {}

  /** Only published courses accept enrollments; re-enrolling returns the existing record. */
  async enroll(user: AuthUser, courseId: string): Promise<EnrollResult> {
    const course = await this.catalog.findCourse(courseId);
    if (!course || course.status !== CourseStatus.Published) throw notFound('Course');

    const existing = await this.repository.findByUserAndCourse(user.id, courseId);
    if (existing) {
      if (existing.status === EnrollmentStatus.Cancelled) {
        return { enrollment: await this.reactivate(existing.id), created: false };
      }
      return { enrollment: await this.getEnrollmentDto(existing.id), created: false };
    }

    const { enrollment, created } = await this.repository.createIfAbsent(user.id, courseId);
    if (created) await this.notifications.notify(user.id, NotificationType.Enrolled, course);
    return { enrollment: await this.getEnrollmentDto(enrollment.id), created };
  }

  /**
   * Re-opens a cancelled enrollment in one transaction with the row locked. The new status follows
   * the already saved progress (same rule as `applyProgress`): `completed` if it meets
   * `COMPLETION_THRESHOLD`, otherwise `active`.
   */
  private reactivate(enrollmentId: string): Promise<EnrollmentDto> {
    return this.repository.transaction(async (manager) => {
      const locked = await this.lockForUpdate(enrollmentId, manager);
      if (locked.status === EnrollmentStatus.Cancelled) {
        const counts = await this.repository.findWithCounts(locked.id, manager);
        if (!counts) throw notFound('Enrollment');
        await this.syncStatus(
          locked,
          calculateProgress(counts.completedLessons, counts.totalLessons),
          manager,
        );
      }
      return this.getEnrollmentDto(locked.id, manager);
    });
  }

  async listMine(user: AuthUser, query: EnrollmentListQueryDto): Promise<Paginated<EnrollmentDto>> {
    const { direction } = parseSort(query.sort, '-enrolledAt');
    const [rows, total] = await this.repository.findPageForUser(user.id, query, direction);
    return toPaginated(rows.map(toEnrollmentDto), total, query);
  }

  /** The user's enrollment in the course in any status; `null` if there was none. */
  async findMine(user: AuthUser, courseId: string): Promise<EnrollmentDto | null> {
    const enrollment = await this.repository.findByUserAndCourse(user.id, courseId);
    return enrollment ? this.getEnrollmentDto(enrollment.id) : null;
  }

  /**
   * Access to course content (lessons, live sessions): admin always, instructor for own courses,
   * student with an active (not cancelled) enrollment. Otherwise 404.
   * Returns the student's enrollment, or `null` for instructor / admin.
   */
  async assertContentAccess(
    user: AuthUser,
    course: Pick<CourseEntity, 'id' | 'instructorId'>,
    resource = 'Course',
  ): Promise<EnrollmentEntity | null> {
    if (user.role === Role.Admin) return null;
    if (user.role === Role.Instructor) {
      if (course.instructorId !== user.id) throw notFound(resource);
      return null;
    }
    const enrollment = await this.repository.findByUserAndCourse(user.id, course.id);
    if (!enrollment || enrollment.status === EnrollmentStatus.Cancelled) {
      throw notFound(resource);
    }
    return enrollment;
  }

  /** Locks the enrollment row for the rest of the transaction. */
  async lockForUpdate(enrollmentId: string, manager: EntityManager): Promise<EnrollmentEntity> {
    const enrollment = await this.repository.findByIdForUpdate(enrollmentId, manager);
    if (!enrollment) throw notFound('Enrollment');
    return enrollment;
  }

  /** Moves the enrollment to `completed` (or back to `active`) according to its progress. */
  async applyProgress(
    enrollment: EnrollmentEntity,
    progress: CourseProgressDto,
    manager: EntityManager,
  ): Promise<EnrollmentEntity> {
    if (enrollment.status === EnrollmentStatus.Cancelled) return enrollment;
    return this.syncStatus(enrollment, progress, manager);
  }

  /** Sets `active` / `completed` (with `completedAt`) from progress; saves only on change. */
  private async syncStatus(
    enrollment: EnrollmentEntity,
    progress: CourseProgressDto,
    manager: EntityManager,
  ): Promise<EnrollmentEntity> {
    const status = resolveEnrollmentStatus(progress);
    if (status === enrollment.status) return enrollment;

    enrollment.status = status;
    enrollment.completedAt = status === EnrollmentStatus.Completed ? new Date() : null;
    return this.repository.save(enrollment, manager);
  }

  async getEnrollmentDto(id: string, manager?: EntityManager): Promise<EnrollmentDto> {
    const row = await this.repository.findWithCounts(id, manager);
    if (!row) throw notFound('Enrollment');
    return toEnrollmentDto(row);
  }
}
