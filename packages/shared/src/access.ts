import { Role } from './enums';

const ALL: readonly Role[] = [Role.Student, Role.Instructor, Role.Admin];

/**
 * Action -> roles allowed to perform it (Overview 3.5).
 * A role outside the list gets 403. Conditions such as course ownership or an active
 * enrollment are checked by api services and answered with 404.
 * Public endpoints (`POST /auth/login`, `POST /auth/refresh`, `GET /health`) are not listed.
 */
export const ACCESS = {
  auth: {
    /** GET /auth/me */
    me: ALL,
    /** POST /auth/logout */
    logout: ALL,
  },
  courses: {
    /** GET /courses: student sees published, instructor published + own, admin all */
    list: ALL,
    /** GET /courses/:id: same visibility as the list */
    view: ALL,
  },
  enrollments: {
    /** POST /courses/:id/enrollments */
    create: [Role.Student],
    /** GET /me/enrollments */
    listMine: [Role.Student],
    /** GET /me/enrollments/:courseId */
    viewMine: [Role.Student],
  },
  lessons: {
    /** GET /lessons/:id: student (active enrollment), instructor (own course), admin */
    view: ALL,
    /** PUT /lessons/:id/progress: student (active enrollment) */
    updateProgress: [Role.Student],
  },
  liveSessions: {
    /** GET /courses/:id/live-sessions: student (active enrollment), instructor (own course), admin */
    list: ALL,
    /** POST /live-sessions/:id/join: student (active enrollment), instructor (own course) */
    join: [Role.Student, Role.Instructor],
  },
  reports: {
    /** GET /courses/:id/report: instructor (own course), admin */
    view: [Role.Instructor, Role.Admin],
  },
  roster: {
    /** GET /courses/:id/students: instructor (own course), admin */
    view: [Role.Instructor, Role.Admin],
  },
  activity: {
    /** GET /courses/:id/activity: instructor (own course), admin */
    view: [Role.Instructor, Role.Admin],
  },
  coursePreview: {
    /** GET /courses/:id/preview, its modules and lessons: same visibility as GET /courses/:id */
    view: ALL,
  },
  announcements: {
    /** GET /courses/:id/announcements: student (active enrollment), instructor (own course), admin */
    list: ALL,
    /** POST /courses/:id/announcements: instructor (own course), admin */
    create: [Role.Instructor, Role.Admin],
  },
  notifications: {
    /** GET /me/notifications, GET /me/notifications/unread-count */
    list: [Role.Student],
    /** POST /me/notifications/read */
    markRead: [Role.Student],
  },
} as const satisfies Record<string, Record<string, readonly Role[]>>;

export type AccessMap = typeof ACCESS;

/** True when `role` is listed in `allowed` (e.g. `canAccess(user.role, ACCESS.reports.view)`). */
export function canAccess(role: Role | null | undefined, allowed: readonly Role[]): boolean {
  return role !== null && role !== undefined && allowed.includes(role);
}
