import { type CourseDetailsDto, type CourseDto, type Paginated } from '@edtech/shared';
import { Injectable } from '@nestjs/common';
import { type EntityManager } from 'typeorm';

import { notFound } from '../../common/http/not-found';
import { parseSort, toPaginated } from '../../common/pagination/paginate';
import { type AuthUser } from '../../common/types/auth-user';
import { CatalogRepository } from './catalog.repository';
import { toCourseDetailsDto, toCourseDto } from './catalog.mapper';
import { isCourseVisible, visibilityFor } from './course-visibility';
import { type CourseListQueryDto } from './dto/course-list-query.dto';
import { type CourseEntity } from './entities/course.entity';
import { type LessonEntity } from './entities/lesson.entity';

@Injectable()
export class CatalogService {
  constructor(private readonly repository: CatalogRepository) {}

  async listCourses(user: AuthUser, query: CourseListQueryDto): Promise<Paginated<CourseDto>> {
    const sort = parseSort<'title' | 'createdAt'>(query.sort, '-createdAt');
    const [courses, total] = await this.repository.findPage({
      visibility: visibilityFor(user),
      q: query.q,
      status: query.status,
      sortField: sort.field,
      sortDirection: sort.direction,
      page: query.page,
      pageSize: query.pageSize,
    });
    const counts = await this.repository.countStructure(courses.map((c) => c.id));
    const items = courses.map((course) =>
      toCourseDto(course, counts.get(course.id) ?? { moduleCount: 0, lessonCount: 0 }),
    );
    return toPaginated(items, total, query);
  }

  async getCourseDetails(user: AuthUser, id: string): Promise<CourseDetailsDto> {
    const course = await this.repository.findDetails(id);
    if (!course || !isCourseVisible(user, course)) throw notFound('Course');
    return toCourseDetailsDto(course);
  }

  // ---- used by other modules (enrollments, learning, live-sessions, reports) ----

  findCourse(id: string): Promise<CourseEntity | null> {
    return this.repository.findById(id);
  }

  findLessonWithCourse(id: string): Promise<LessonEntity | null> {
    return this.repository.findLessonWithCourse(id);
  }

  countLessons(courseId: string, manager?: EntityManager): Promise<number> {
    return this.repository.countLessons(courseId, manager);
  }
}
