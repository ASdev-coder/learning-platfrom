import {
  type CoursePreviewDto,
  type PreviewLessonDto,
  type PreviewModuleDto,
} from '@edtech/shared';

import { type CourseEntity } from '../catalog/entities/course.entity';
import { type ModuleEntity } from '../catalog/entities/module.entity';
import { toInstructorSummaryDto } from '../users/users.mapper';
import {
  type CourseOutlineStats,
  type LessonWithNext,
  type ModuleStats,
} from './course-preview.repository';

export function toCoursePreviewDto(
  course: CourseEntity,
  stats: CourseOutlineStats,
): CoursePreviewDto {
  if (!course.instructor) throw new Error('Relation "course.instructor" is not loaded');
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    status: course.status,
    instructor: toInstructorSummaryDto(course.instructor),
    moduleCount: stats.moduleCount,
    lessonCount: stats.lessonCount,
    durationMin: stats.durationMin,
    firstLessonId: stats.firstLessonId,
  };
}

export function toPreviewModuleDto(module: ModuleEntity, stats: ModuleStats): PreviewModuleDto {
  return {
    id: module.id,
    title: module.title,
    position: module.position,
    lessonCount: stats.lessonCount,
    durationMin: stats.durationMin,
  };
}

export function toPreviewLessonDto({ lesson, nextLessonId }: LessonWithNext): PreviewLessonDto {
  return {
    id: lesson.id,
    moduleId: lesson.moduleId,
    title: lesson.title,
    type: lesson.type,
    position: lesson.position,
    durationMin: lesson.durationMin,
    content: lesson.content,
    nextLessonId,
  };
}
