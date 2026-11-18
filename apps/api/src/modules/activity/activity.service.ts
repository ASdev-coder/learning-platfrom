import { type CourseActivityPageDto, Role } from '@edtech/shared';
import { Injectable } from '@nestjs/common';

import { notFound } from '../../common/http/not-found';
import { type AuthUser } from '../../common/types/auth-user';
import { CatalogService } from '../catalog/catalog.service';
import { toCourseActivityDto } from './activity.mapper';
import { ActivityRepository } from './activity.repository';
import { type CourseActivityQueryDto } from './dto/course-activity-query.dto';

@Injectable()
export class ActivityService {
  constructor(
    private readonly catalog: CatalogService,
    private readonly repository: ActivityRepository,
  ) {}

  /** Admin: any course. Instructor: own courses only, otherwise 404. */
  async listActivity(
    user: AuthUser,
    courseId: string,
    query: CourseActivityQueryDto,
  ): Promise<CourseActivityPageDto> {
    const course = await this.catalog.findCourse(courseId);
    const allowed =
      course !== null &&
      (user.role === Role.Admin ||
        (user.role === Role.Instructor && course.instructorId === user.id));
    if (!course || !allowed) throw notFound('Course');

    const { page, pageSize } = query;
    // One extra row tells whether another page exists.
    const rows = await this.repository.findEvents(course.id, (page - 1) * pageSize, pageSize + 1);
    return {
      items: rows.slice(0, pageSize).map(toCourseActivityDto),
      page,
      pageSize,
      hasMore: rows.length > pageSize,
    };
  }
}
