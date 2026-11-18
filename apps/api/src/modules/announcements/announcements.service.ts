import { type AnnouncementDto, type Paginated, Role } from '@edtech/shared';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';

import { notFound } from '../../common/http/not-found';
import { toPaginated } from '../../common/pagination/paginate';
import { type PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { NOW } from '../../common/time/now.provider';
import { type AuthUser } from '../../common/types/auth-user';
import { CatalogService } from '../catalog/catalog.service';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { toAnnouncementDto } from './announcements.mapper';
import { AnnouncementsRepository } from './announcements.repository';
import { type CreateAnnouncementDto } from './dto/create-announcement.dto';

@Injectable()
export class AnnouncementsService {
  constructor(
    private readonly repository: AnnouncementsRepository,
    private readonly catalog: CatalogService,
    private readonly enrollments: EnrollmentsService,
    @Inject(NOW) private readonly now: Date,
  ) {}

  /**
   * Student (active enrollment): published and not expired ones. Owner instructor and admin:
   * all of them, each with its state. Anyone else gets 404.
   */
  async list(
    user: AuthUser,
    courseId: string,
    query: PaginationQueryDto,
  ): Promise<Paginated<AnnouncementDto>> {
    const course = await this.catalog.findCourse(courseId);
    if (!course) throw notFound('Course');
    await this.enrollments.assertContentAccess(user, course);

    const visibleAt = user.role === Role.Student ? this.now : undefined;
    const [rows, total] = await this.repository.findPageForCourse(course.id, query, visibleAt);
    return toPaginated(
      rows.map((row) => toAnnouncementDto(row, this.now)),
      total,
      query,
    );
  }

  /** Admin: any course. Instructor: own courses only, otherwise 404. */
  async create(
    user: AuthUser,
    courseId: string,
    input: CreateAnnouncementDto,
  ): Promise<AnnouncementDto> {
    const course = await this.catalog.findCourse(courseId);
    if (!course) throw notFound('Course');
    await this.enrollments.assertContentAccess(user, course);

    const publishAt = input.publishAt ? new Date(input.publishAt) : this.now;
    const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
    if (expiresAt && expiresAt <= publishAt) {
      throw new BadRequestException('expiresAt must be later than publishAt');
    }

    const created = await this.repository.insert({
      courseId: course.id,
      title: input.title,
      body: input.body,
      publishAt,
      expiresAt,
      createdAt: this.now,
    });
    return toAnnouncementDto(created, this.now);
  }
}
