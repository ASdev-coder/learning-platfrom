import type {
  AnnouncementState,
  CourseActivityType,
  CourseStatus,
  EnrollmentStatus,
  LessonType,
  LiveSessionStatus,
  NotificationType,
  ProgressState,
  Role,
} from './enums';
import type { PaginationQuery } from './pagination';

/**
 * All dates in DTOs are ISO 8601 strings in UTC (e.g. `2026-11-11T10:00:00.000Z`).
 * Convert to the user's time zone only on the web.
 */
export type IsoDateString = string;

// ---------- errors ----------

/** Body of every error response. */
export interface ApiError {
  statusCode: number;
  /** HTTP reason phrase, e.g. `Not Found`. */
  error: string;
  /** Human-readable message, safe to show in the UI. */
  message: string;
  /** Extra data for debugging, e.g. validation errors. */
  details?: unknown;
}

/** Shape of `ApiError.details` for 400 validation errors. */
export interface ValidationErrorDetail {
  field: string;
  messages: string[];
}

// ---------- auth ----------

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  /** Access token lifetime in seconds. */
  expiresIn: number;
}

/** Response of `POST /auth/login`. `POST /auth/refresh` returns plain `AuthTokens`. */
export interface LoginResponse extends AuthTokens {
  user: MeDto;
}

export interface MeDto {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  createdAt: IsoDateString;
}

// ---------- catalog ----------

export interface InstructorSummaryDto {
  id: string;
  fullName: string;
}

export interface CourseDto {
  id: string;
  title: string;
  description: string;
  status: CourseStatus;
  instructor: InstructorSummaryDto;
  moduleCount: number;
  lessonCount: number;
  createdAt: IsoDateString;
}

export interface CourseListQuery extends PaginationQuery {
  /** Case-insensitive search in title and description. */
  q?: string;
  status?: CourseStatus;
}

/** Allowed `sort` values for `GET /courses` (default `-createdAt`). */
export const COURSE_SORT_VALUES = ['title', '-title', 'createdAt', '-createdAt'] as const;
export type CourseSort = (typeof COURSE_SORT_VALUES)[number];

export interface LessonSummaryDto {
  id: string;
  title: string;
  type: LessonType;
  position: number;
  durationMin: number;
}

export interface ModuleDto {
  id: string;
  title: string;
  position: number;
  lessons: LessonSummaryDto[];
}

export interface CourseDetailsDto extends CourseDto {
  /** Ordered by `position`; lessons inside each module are ordered by `position` too. */
  modules: ModuleDto[];
}

export interface LessonDto {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  type: LessonType;
  content: string;
  /** First link found in the content of a video lesson; `null` for other lessons or when there is none. */
  videoUrl: string | null;
  position: number;
  durationMin: number;
  /** Current user's progress on the lesson; `null` for instructor and admin. */
  progressState: ProgressState | null;
}

// ---------- enrollments & progress ----------

export interface CourseProgressDto {
  completedLessons: number;
  totalLessons: number;
  /** completedLessons / totalLessons, 0..1. */
  ratio: number;
  /** Rounded percentage, 0..100. */
  percent: number;
}

export interface EnrollmentCourseDto {
  id: string;
  title: string;
  status: CourseStatus;
}

export interface EnrollmentDto {
  id: string;
  courseId: string;
  course: EnrollmentCourseDto;
  status: EnrollmentStatus;
  enrolledAt: IsoDateString;
  completedAt: IsoDateString | null;
  progress: CourseProgressDto;
  completedLessonIds: string[];
}

/** `GET /me/enrollments/:courseId`: `enrollment` is `null` when the user never enrolled. */
export interface MyCourseEnrollmentDto {
  enrollment: EnrollmentDto | null;
}

/** Allowed `sort` values for `GET /me/enrollments` (default `-enrolledAt`). */
export const ENROLLMENT_SORT_VALUES = ['enrolledAt', '-enrolledAt'] as const;
export type EnrollmentSort = (typeof ENROLLMENT_SORT_VALUES)[number];

export interface UpdateProgressRequest {
  state: ProgressState;
}

export interface ProgressDto {
  lessonId: string;
  state: ProgressState;
  completedAt: IsoDateString | null;
}

/** Response of `PUT /lessons/:id/progress`: the lesson progress and the recalculated enrollment. */
export interface UpdateProgressResponse {
  progress: ProgressDto;
  enrollment: EnrollmentDto;
}

// ---------- live sessions ----------

export interface LiveSessionDto {
  id: string;
  courseId: string;
  title: string;
  startsAt: IsoDateString;
  endsAt: IsoDateString;
  status: LiveSessionStatus;
  /** Whether the current user has joined (an Attendance exists). */
  attended: boolean;
  /** Users who have joined the session. */
  attendeeCount: number;
}

/** Allowed `sort` values for `GET /courses/:id/live-sessions` (default `startsAt`). */
export const LIVE_SESSION_SORT_VALUES = ['startsAt', '-startsAt'] as const;
export type LiveSessionSort = (typeof LIVE_SESSION_SORT_VALUES)[number];

export interface JoinLiveSessionResponse {
  sessionId: string;
  joinUrl: string;
  /** Time of the first join; repeated joins return the same value. */
  joinedAt: IsoDateString;
}

// ---------- announcements ----------

export interface AnnouncementDto {
  id: string;
  courseId: string;
  title: string;
  body: string;
  /** When the announcement became (or becomes) visible to students. */
  publishAt: IsoDateString;
  expiresAt: IsoDateString | null;
  createdAt: IsoDateString;
  /** Students only get `active` ones; instructor and admin also see the other two. */
  state: AnnouncementState;
}

export interface CreateAnnouncementRequest {
  title: string;
  body: string;
  /** Default: now. A later moment schedules the announcement. */
  publishAt?: IsoDateString;
  /** Default: never. Must be later than `publishAt`. */
  expiresAt?: IsoDateString;
}

// ---------- reports ----------

export interface LiveSessionAttendanceDto {
  sessionId: string;
  title: string;
  startsAt: IsoDateString;
  endsAt: IsoDateString;
  status: LiveSessionStatus;
  /** Enrolled users who joined the session. */
  attendeeCount: number;
  /** attendeeCount / enrolledCount, 0..1 (0 when nobody is enrolled). */
  attendanceRate: number;
}

export interface CourseReportDto {
  courseId: string;
  courseTitle: string;
  /** Enrollments that are not cancelled. */
  enrolledCount: number;
  completedCount: number;
  /** Average progress ratio of enrolled users, 0..1. */
  averageProgress: number;
  liveSessions: LiveSessionAttendanceDto[];
}

// ---------- course students ----------

export interface StudentLessonDto {
  lessonId: string;
  title: string;
  state: ProgressState;
  completedAt: IsoDateString | null;
}

/** One enrolled (not cancelled) student of a course. */
export interface CourseStudentDto {
  userId: string;
  fullName: string;
  email: string;
  status: EnrollmentStatus;
  enrolledAt: IsoDateString;
  progress: CourseProgressDto;
  /** Live sessions of the course the student joined. */
  attendedSessions: number;
  /** Every lesson of the course in course order (module position, then lesson position). */
  lessons: StudentLessonDto[];
}

export interface CourseStudentListQuery extends PaginationQuery {
  /** Case-insensitive search in full name and email. */
  q?: string;
}

/**
 * Allowed `sort` values for `GET /courses/:id/students` (default `progress`).
 * Ties are broken by user id; `fullName` compares by code point.
 */
export const COURSE_STUDENT_SORT_VALUES = [
  'progress',
  '-progress',
  'fullName',
  '-fullName',
  'enrolledAt',
  '-enrolledAt',
] as const;
export type CourseStudentSort = (typeof COURSE_STUDENT_SORT_VALUES)[number];

// ---------- notifications ----------

/**
 * Position of a notification in the feed (newest first). Opaque for the web: it is only sent
 * back as `before` / `after` / `upTo`.
 */
export type NotificationCursor = string;

export interface NotificationDto {
  id: string;
  type: NotificationType;
  courseId: string;
  /** Course title at the moment of the event. */
  courseTitle: string;
  createdAt: IsoDateString;
  readAt: IsoDateString | null;
  cursor: NotificationCursor;
}

/**
 * Query of `GET /me/notifications`: `before` pages back through older notifications,
 * `after` returns the ones that appeared since the newest notification the web already has.
 */
export interface NotificationFeedQuery {
  before?: NotificationCursor;
  after?: NotificationCursor;
  limit?: number;
}

export interface NotificationFeedDto {
  /** Newest first. */
  items: NotificationDto[];
  /** More notifications exist beyond the last item (in the requested direction). */
  hasMore: boolean;
}

/** Body of `POST /me/notifications/read`: marks every notification up to `upTo` (inclusive). */
export interface MarkNotificationsReadRequest {
  upTo: NotificationCursor;
}

export interface UnreadCountDto {
  count: number;
}

// ---------- course activity ----------

export interface ActivityStudentDto {
  id: string;
  fullName: string;
}

/** One event of a course: an enrollment, a completed lesson or a joined live session. */
export interface CourseActivityDto {
  /** Unique within the feed: `<type>:<id of the source row>`. */
  id: string;
  type: CourseActivityType;
  occurredAt: IsoDateString;
  student: ActivityStudentDto;
  /** Set for `lesson_completed`. */
  lesson: { id: string; title: string } | null;
  /** Set for `session_joined`. */
  session: { id: string; title: string } | null;
}

/** Query of `GET /courses/:id/activity`. */
export interface CourseActivityQuery {
  page?: number;
  pageSize?: number;
}

/**
 * A page of the course activity feed, newest first.
 * Events at the same moment are ordered by type, then by id.
 */
export interface CourseActivityPageDto {
  items: CourseActivityDto[];
  page: number;
  pageSize: number;
  /** More events exist after this page. */
  hasMore: boolean;
}

// ---------- course preview ----------

/** Header of the course preview page. */
export interface CoursePreviewDto {
  id: string;
  title: string;
  description: string;
  status: CourseStatus;
  instructor: InstructorSummaryDto;
  moduleCount: number;
  lessonCount: number;
  /** Sum of lesson durations, minutes. */
  durationMin: number;
  /** First lesson in course order (module position, then lesson position); `null` if none. */
  firstLessonId: string | null;
}

export interface PreviewModuleDto {
  id: string;
  title: string;
  position: number;
  lessonCount: number;
  /** Sum of the module's lesson durations, minutes. */
  durationMin: number;
}

/** A lesson as the preview shows it; `content` is Markdown. */
export interface PreviewLessonDto {
  id: string;
  moduleId: string;
  title: string;
  type: LessonType;
  position: number;
  durationMin: number;
  content: string;
  /** Next lesson in course order; `null` for the last one. */
  nextLessonId: string | null;
}

// ---------- misc ----------

export interface HealthDto {
  status: 'ok';
  database: 'up';
}
