import { type ProgressDto } from '@edtech/shared';

import { type LessonProgressEntity } from './entities/lesson-progress.entity';

export function toProgressDto(progress: LessonProgressEntity): ProgressDto {
  return {
    lessonId: progress.lessonId,
    state: progress.state,
    completedAt: progress.completedAt?.toISOString() ?? null,
  };
}
