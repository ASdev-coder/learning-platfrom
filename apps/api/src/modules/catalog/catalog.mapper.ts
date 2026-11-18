import {
  type CourseDetailsDto,
  type CourseDto,
  type LessonDto,
  type LessonSummaryDto,
  type ModuleDto,
  LessonType,
  type ProgressState,
  URL_PATTERN,
} from '@edtech/shared';

import { toInstructorSummaryDto } from '../users/users.mapper';
import { type CourseStructureCounts } from './catalog.repository';
import { type CourseEntity } from './entities/course.entity';
import { type LessonEntity } from './entities/lesson.entity';
import { type ModuleEntity } from './entities/module.entity';

function requireRelation<T>(value: T | undefined, name: string): T {
  if (value === undefined) throw new Error(`Relation "${name}" is not loaded`);
  return value;
}

export function toCourseDto(course: CourseEntity, counts: CourseStructureCounts): CourseDto {
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    status: course.status,
    instructor: toInstructorSummaryDto(requireRelation(course.instructor, 'course.instructor')),
    moduleCount: counts.moduleCount,
    lessonCount: counts.lessonCount,
    createdAt: course.createdAt.toISOString(),
  };
}

export function toLessonSummaryDto(lesson: LessonEntity): LessonSummaryDto {
  return {
    id: lesson.id,
    title: lesson.title,
    type: lesson.type,
    position: lesson.position,
    durationMin: lesson.durationMin,
  };
}

export function toModuleDto(module: ModuleEntity): ModuleDto {
  return {
    id: module.id,
    title: module.title,
    position: module.position,
    lessons: requireRelation(module.lessons, 'module.lessons').map(toLessonSummaryDto),
  };
}

export function toCourseDetailsDto(course: CourseEntity): CourseDetailsDto {
  const modules = requireRelation(course.modules, 'course.modules');
  const lessonCount = modules.reduce((sum, m) => sum + (m.lessons?.length ?? 0), 0);
  return {
    ...toCourseDto(course, { moduleCount: modules.length, lessonCount }),
    modules: modules.map(toModuleDto),
  };
}

function extractVideoUrl(content: string): string | null {
  const match = URL_PATTERN.exec(content);
  return match ? match[0] : null;
}

export function toLessonDto(lesson: LessonEntity, progressState: ProgressState | null): LessonDto {
  const module = requireRelation(lesson.module, 'lesson.module');
  return {
    id: lesson.id,
    courseId: module.courseId,
    moduleId: lesson.moduleId,
    title: lesson.title,
    type: lesson.type,
    content: lesson.content,
    videoUrl: lesson.type === LessonType.Video ? extractVideoUrl(lesson.content) : null,
    position: lesson.position,
    durationMin: lesson.durationMin,
    progressState,
  };
}
