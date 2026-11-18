import { type CourseStudentDto, type Paginated, Role } from '@edtech/shared';
import { Injectable } from '@nestjs/common';

import { notFound } from '../../common/http/not-found';
import { type AuthUser } from '../../common/types/auth-user';
import { CatalogService } from '../catalog/catalog.service';
import { type CourseStudentListQueryDto } from './dto/course-student-list-query.dto';
import { toCourseStudentDto } from './roster.mapper';
import { RosterRepository } from './roster.repository';

@Injectable()
export class RosterService {
  constructor(
    private readonly catalog: CatalogService,
    private readonly repository: RosterRepository,
  ) {}

  /** Admin: any course. Instructor: own courses only, otherwise 404. */
  async listStudents(
    user: AuthUser,
    courseId: string,
    query: CourseStudentListQueryDto,
  ): Promise<Paginated<CourseStudentDto>> {
    const course = await this.catalog.findCourse(courseId);
    const allowed =
      course !== null &&
      (user.role === Role.Admin ||
        (user.role === Role.Instructor && course.instructorId === user.id));
    if (!course || !allowed) throw notFound('Course');

    const { page, pageSize, q } = query;
    const rows = await this.repository.findPage(course.id, {
      q,
      sort: query.sort ?? 'progress',
      page,
      pageSize,
    });
    const total = rows[0]?.total ?? (await this.repository.countStudents(course.id, q));
    return {
      items: rows.map(toCourseStudentDto),
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    };
  }
}
