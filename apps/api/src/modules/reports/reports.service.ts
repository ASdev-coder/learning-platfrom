import { type CourseReportDto, Role } from '@edtech/shared';
import { Injectable } from '@nestjs/common';

import { notFound } from '../../common/http/not-found';
import { type AuthUser } from '../../common/types/auth-user';
import { CatalogService } from '../catalog/catalog.service';
import { toCourseReportDto } from './reports.mapper';
import { ReportsRepository } from './reports.repository';

@Injectable()
export class ReportsService {
  constructor(
    private readonly catalog: CatalogService,
    private readonly repository: ReportsRepository,
  ) {}

  /** Admin: any course. Instructor: own courses only, otherwise 404. */
  async getCourseReport(user: AuthUser, courseId: string): Promise<CourseReportDto> {
    const course = await this.catalog.findCourse(courseId);
    const allowed =
      course !== null &&
      (user.role === Role.Admin ||
        (user.role === Role.Instructor && course.instructorId === user.id));
    if (!course || !allowed) throw notFound('Course');

    const [stats, sessions] = await Promise.all([
      this.repository.enrollmentStats(course.id),
      this.repository.sessionAttendance(course.id),
    ]);
    return toCourseReportDto(course, stats, sessions);
  }
}
