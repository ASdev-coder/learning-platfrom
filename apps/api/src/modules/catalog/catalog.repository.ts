import { CourseStatus } from '@edtech/shared';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { Brackets, DataSource, type EntityManager } from 'typeorm';

import { pageOffset, type PageRequest } from '../../common/pagination/paginate';
import { type CourseVisibility } from './course-visibility';
import { CourseEntity } from './entities/course.entity';
import { LessonEntity } from './entities/lesson.entity';
import { ModuleEntity } from './entities/module.entity';

export interface CourseSearch extends PageRequest {
  visibility: CourseVisibility;
  q?: string;
  status?: CourseStatus;
  sortField: 'title' | 'createdAt';
  sortDirection: 'ASC' | 'DESC';
}

export interface CourseStructureCounts {
  moduleCount: number;
  lessonCount: number;
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Query-builder code of the catalog module (kept out of the service). */
@Injectable()
export class CatalogRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findPage(search: CourseSearch): Promise<[CourseEntity[], number]> {
    const qb = this.dataSource
      .getRepository(CourseEntity)
      .createQueryBuilder('course')
      .innerJoinAndSelect('course.instructor', 'instructor');

    const { visibility } = search;
    if (visibility.kind === 'published') {
      qb.andWhere('course.status = :published', { published: CourseStatus.Published });
    } else if (visibility.kind === 'publishedOrOwn') {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('course.status = :published', { published: CourseStatus.Published })
            .orWhere('course.instructorId = :ownerId', { ownerId: visibility.instructorId }),
        ),
      );
    }
    if (search.status) qb.andWhere('course.status = :status', { status: search.status });
    if (search.q) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('course.title ILIKE :q', { q: `%${escapeLike(search.q ?? '')}%` })
            .orWhere('course.description ILIKE :q'),
        ),
      );
    }

    return qb
      .orderBy(`course.${search.sortField}`, search.sortDirection)
      .addOrderBy('course.id', 'ASC')
      .skip(pageOffset(search))
      .take(search.pageSize)
      .getManyAndCount();
  }

  /** Module and lesson counts per course, one grouped query. */
  async countStructure(courseIds: string[]): Promise<Map<string, CourseStructureCounts>> {
    const result = new Map<string, CourseStructureCounts>();
    if (courseIds.length === 0) return result;

    const rows = await this.dataSource
      .getRepository(ModuleEntity)
      .createQueryBuilder('module')
      .leftJoin('module.lessons', 'lesson')
      .select('module.courseId', 'courseId')
      .addSelect('COUNT(DISTINCT module.id)::int', 'moduleCount')
      .addSelect('COUNT(lesson.id)::int', 'lessonCount')
      .where('module.courseId IN (:...courseIds)', { courseIds })
      .groupBy('module.courseId')
      .getRawMany<{ courseId: string; moduleCount: number; lessonCount: number }>();

    for (const row of rows) {
      result.set(row.courseId, { moduleCount: row.moduleCount, lessonCount: row.lessonCount });
    }
    return result;
  }

  findDetails(id: string): Promise<CourseEntity | null> {
    return this.dataSource
      .getRepository(CourseEntity)
      .createQueryBuilder('course')
      .innerJoinAndSelect('course.instructor', 'instructor')
      .leftJoinAndSelect('course.modules', 'module')
      .leftJoinAndSelect('module.lessons', 'lesson')
      .where('course.id = :id', { id })
      .orderBy('module.position', 'ASC')
      .addOrderBy('lesson.position', 'ASC')
      .getOne();
  }

  findById(id: string): Promise<CourseEntity | null> {
    return this.dataSource.getRepository(CourseEntity).findOneBy({ id });
  }

  /** Lesson with its module and course (needed for access checks). */
  findLessonWithCourse(id: string): Promise<LessonEntity | null> {
    return this.dataSource.getRepository(LessonEntity).findOne({
      where: { id },
      relations: { module: { course: true } },
    });
  }

  countLessons(
    courseId: string,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<number> {
    return manager
      .getRepository(LessonEntity)
      .createQueryBuilder('lesson')
      .innerJoin('lesson.module', 'module')
      .where('module.courseId = :courseId', { courseId })
      .getCount();
  }
}
