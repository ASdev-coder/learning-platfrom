import {
  type CourseListQuery,
  type CourseStudentListQuery,
  type PaginationQuery,
} from '@edtech/shared';

/**
 * All TanStack Query keys. Prefix keys (`courses.all`, `enrollments.all`, ...) are used for
 * invalidation; mutations invalidate only their own keys.
 */
export const queryKeys = {
  me: () => ['auth', 'me'] as const,
  courses: {
    all: () => ['courses'] as const,
    list: (query: CourseListQuery) => ['courses', 'list', query] as const,
    detail: (id: string) => ['courses', 'detail', id] as const,
  },
  enrollments: {
    all: () => ['enrollments'] as const,
    pages: () => ['enrollments', 'mine'] as const,
    mine: (query: PaginationQuery) => ['enrollments', 'mine', query] as const,
    course: (courseId: string) => ['enrollments', 'course', courseId] as const,
  },
  lessons: {
    detail: (id: string) => ['lessons', 'detail', id] as const,
  },
  liveSessions: {
    all: () => ['live-sessions'] as const,
    course: (courseId: string) => ['live-sessions', 'list', courseId] as const,
    list: (courseId: string, query: PaginationQuery) =>
      ['live-sessions', 'list', courseId, query] as const,
  },
  reports: {
    course: (courseId: string) => ['reports', 'course', courseId] as const,
  },
  roster: {
    students: (courseId: string, query: CourseStudentListQuery) =>
      ['roster', 'students', courseId, query] as const,
  },
  activity: {
    feed: (courseId: string) => ['activity', 'feed', courseId] as const,
  },
  announcements: {
    course: (courseId: string) => ['announcements', 'course', courseId] as const,
  },
  notifications: {
    all: () => ['notifications'] as const,
    feed: () => ['notifications', 'feed'] as const,
    /** Polling for notifications newer than the top of `feed`. */
    updates: () => ['notifications', 'updates'] as const,
    unreadCount: () => ['notifications', 'unread-count'] as const,
  },
} as const;
