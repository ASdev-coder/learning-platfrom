import {
  ACCESS,
  canAccess,
  CourseStatus,
  Role,
  type CourseDto,
  type EnrollmentDto,
  type MeDto,
} from '@edtech/shared';

export interface CourseCapabilities {
  /** Student, published course, not enrolled yet. */
  canEnroll: boolean;
  /** `GET /lessons/:id` would succeed (role + enrollment / ownership). */
  canOpenLessons: boolean;
  /** `GET /courses/:id/live-sessions` would succeed. */
  canViewLiveSessions: boolean;
  /** `GET /courses/:id/report` would succeed. */
  canViewReport: boolean;
  /** `GET /courses/:id/activity` would succeed. */
  canViewActivity: boolean;
  /** `GET /courses/:id/announcements` would succeed. */
  canViewAnnouncements: boolean;
  /** `POST /courses/:id/announcements` would succeed. */
  canPostAnnouncements: boolean;
}

/**
 * What the current user may do with a course. Roles come from `ACCESS` (403 on the api);
 * the ownership / active-enrollment conditions mirror the api services (404 there), so the
 * UI does not offer links that would fail.
 */
export function getCourseCapabilities(
  user: MeDto | null,
  course: Pick<CourseDto, 'status' | 'instructor'>,
  enrollment: EnrollmentDto | undefined,
): CourseCapabilities {
  const role = user?.role;
  const isOwner = role === Role.Instructor && course.instructor.id === user?.id;
  const isAdmin = role === Role.Admin;
  const isEnrolledStudent = role === Role.Student && enrollment !== undefined;
  const hasCourseAccess = isAdmin || isOwner || isEnrolledStudent;

  return {
    canEnroll:
      canAccess(role, ACCESS.enrollments.create) &&
      course.status === CourseStatus.Published &&
      enrollment === undefined,
    canOpenLessons: canAccess(role, ACCESS.lessons.view) && hasCourseAccess,
    canViewLiveSessions: canAccess(role, ACCESS.liveSessions.list) && hasCourseAccess,
    canViewReport: canAccess(role, ACCESS.reports.view) && (isAdmin || isOwner),
    canViewActivity: canAccess(role, ACCESS.activity.view) && (isAdmin || isOwner),
    canViewAnnouncements: canAccess(role, ACCESS.announcements.list) && hasCourseAccess,
    canPostAnnouncements: canAccess(role, ACCESS.announcements.create) && (isAdmin || isOwner),
  };
}

/**
 * Roles that can see non-published courses in `GET /courses` (Overview 4.2: student sees
 * published only, instructor published + own, admin all). `ACCESS` has no entry for this
 * visibility rule, so it is expressed here next to the other role-derived capabilities.
 */
const NON_PUBLISHED_VISIBLE_TO: readonly Role[] = [Role.Instructor, Role.Admin];

export interface CatalogCapabilities {
  /** The `status` filter of `GET /courses` makes sense (the role can see non-published courses). */
  canFilterStatus: boolean;
}

export function getCatalogCapabilities(user: Pick<MeDto, 'role'> | null): CatalogCapabilities {
  const role = user?.role;
  return {
    canFilterStatus:
      canAccess(role, ACCESS.courses.list) && canAccess(role, NON_PUBLISHED_VISIBLE_TO),
  };
}
