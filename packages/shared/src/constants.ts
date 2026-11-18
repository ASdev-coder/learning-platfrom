/**
 * Share of completed lessons (0..1) at which an enrollment becomes `completed`.
 * `1` means every lesson of the course must be completed.
 */
export const COMPLETION_THRESHOLD = 1;

/** Pagination limits used by every list endpoint. */
export const PAGINATION = {
  defaultPage: 1,
  defaultPageSize: 20,
  maxPageSize: 100,
} as const;

/** Page size limits of `GET /me/notifications`. */
export const NOTIFICATION_FEED = {
  defaultLimit: 10,
  maxLimit: 50,
} as const;

/** Field limits of a course announcement. */
export const ANNOUNCEMENT = {
  titleMaxLength: 120,
  bodyMaxLength: 2000,
} as const;

/** Page size limits of `GET /courses/:id/activity`. */
export const COURSE_ACTIVITY_FEED = {
  defaultPageSize: 50,
  maxPageSize: 100,
} as const;

/** Access token lifetime (seconds): 15 minutes. */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

/** Refresh token lifetime (seconds): 7 days. */
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
