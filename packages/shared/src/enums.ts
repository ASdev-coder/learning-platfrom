/** User role. Drives `ACCESS` on both api (`@Roles()`) and web (routes, navigation). */
export enum Role {
  Student = 'student',
  Instructor = 'instructor',
  Admin = 'admin',
}

export enum CourseStatus {
  Draft = 'draft',
  Published = 'published',
  Archived = 'archived',
}

export enum EnrollmentStatus {
  Active = 'active',
  Completed = 'completed',
  Cancelled = 'cancelled',
}

export enum LessonType {
  Video = 'video',
  Text = 'text',
  Quiz = 'quiz',
}

export enum LiveSessionStatus {
  Scheduled = 'scheduled',
  Live = 'live',
  Completed = 'completed',
  Cancelled = 'cancelled',
}

export enum ProgressState {
  NotStarted = 'not_started',
  InProgress = 'in_progress',
  Completed = 'completed',
}

/** What happened; the web builds the notification text and icon from it. */
export enum NotificationType {
  Enrolled = 'enrolled',
  CourseCompleted = 'course_completed',
}

/** Where an announcement is in its life: waiting for `publishAt`, visible, or past `expiresAt`. */
export enum AnnouncementState {
  Scheduled = 'scheduled',
  Active = 'active',
  Expired = 'expired',
}

/** Kind of a course activity event (`GET /courses/:id/activity`). */
export enum CourseActivityType {
  Enrolled = 'enrolled',
  LessonCompleted = 'lesson_completed',
  SessionJoined = 'session_joined',
}

export const ROLES: readonly Role[] = [Role.Student, Role.Instructor, Role.Admin];
