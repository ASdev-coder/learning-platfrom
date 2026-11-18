import { Role } from '@edtech/shared';

/** Web routes (pages from Overview 4.4). */
export const PATHS = {
  home: '/',
  login: '/login',
  courses: '/courses',
  course: (id: string) => `/courses/${encodeURIComponent(id)}`,
  myCourses: '/my-courses',
  lesson: (id: string) => `/lessons/${encodeURIComponent(id)}`,
  liveSessions: (courseId: string) => `/courses/${encodeURIComponent(courseId)}/live`,
  report: (courseId: string) => `/courses/${encodeURIComponent(courseId)}/report`,
  students: (courseId: string) => `/courses/${encodeURIComponent(courseId)}/students`,
  activity: (courseId: string) => `/courses/${encodeURIComponent(courseId)}/activity`,
  coursePreview: (courseId: string) => `/courses/${encodeURIComponent(courseId)}/preview`,
  notifications: '/notifications',
  forbidden: '/403',
} as const;

const HOME_BY_ROLE: Record<Role, string> = {
  [Role.Student]: PATHS.myCourses,
  [Role.Instructor]: PATHS.courses,
  [Role.Admin]: PATHS.courses,
};

/** Start page after login: student -> `/my-courses`, instructor and admin -> `/courses`. */
export function homePathFor(role: Role): string {
  return HOME_BY_ROLE[role];
}
