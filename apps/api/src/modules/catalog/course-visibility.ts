import { CourseStatus, Role } from '@edtech/shared';

import { type AuthUser } from '../../common/types/auth-user';
import { type CourseEntity } from './entities/course.entity';

/**
 * Which courses a user may see in the catalog (Overview 3.5):
 * student - published; instructor - published + own (any status); admin - all.
 */
export type CourseVisibility =
  { kind: 'all' } | { kind: 'published' } | { kind: 'publishedOrOwn'; instructorId: string };

export function visibilityFor(user: AuthUser): CourseVisibility {
  switch (user.role) {
    case Role.Admin:
      return { kind: 'all' };
    case Role.Instructor:
      return { kind: 'publishedOrOwn', instructorId: user.id };
    default:
      return { kind: 'published' };
  }
}

export function isCourseVisible(
  user: AuthUser,
  course: Pick<CourseEntity, 'status' | 'instructorId'>,
): boolean {
  const visibility = visibilityFor(user);
  if (visibility.kind === 'all') return true;
  if (course.status === CourseStatus.Published) return true;
  return visibility.kind === 'publishedOrOwn' && course.instructorId === visibility.instructorId;
}
