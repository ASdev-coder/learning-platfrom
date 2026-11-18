import {
  CourseStatus,
  EnrollmentStatus,
  LessonType,
  LiveSessionStatus,
  NotificationType,
  ProgressState,
  Role,
  type AnnouncementDto,
  type CourseDetailsDto,
  type EnrollmentDto,
  type LessonDto,
  type LiveSessionDto,
  type MeDto,
  type NotificationDto,
} from '@edtech/shared';

/**
 * In-memory backend state for MSW handlers. Shapes come from `@edtech/shared`; it is reset
 * before every test (`resetDb()` in `setup.ts`).
 */

export const PASSWORD = 'Password123!';

export interface DbUser extends MeDto {
  password: string;
}

export interface DbEnrollment {
  id: string;
  userId: string;
  courseId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  completedAt: string | null;
}

export type DbLesson = Omit<LessonDto, 'progressState'>;
export type DbLiveSession = Omit<LiveSessionDto, 'attended' | 'attendeeCount'>;
/** The fake api uses the notification id as its (opaque) cursor. */
export type DbNotification = Omit<NotificationDto, 'cursor'> & { userId: string };

/** State is derived from the dates when the fake api answers. */
export type DbAnnouncement = Omit<AnnouncementDto, 'state'>;

export interface Db {
  users: DbUser[];
  courses: CourseDetailsDto[];
  lessons: DbLesson[];
  enrollments: DbEnrollment[];
  /** key: `${enrollmentId}:${lessonId}` */
  progress: Map<string, ProgressState>;
  liveSessions: DbLiveSession[];
  /** key: `${sessionId}:${userId}` */
  attendance: Set<string>;
  notifications: DbNotification[];
  announcements: DbAnnouncement[];
  /** token -> userId */
  accessTokens: Map<string, string>;
  /** token -> userId */
  refreshTokens: Map<string, string>;
  tokenCounter: number;
}

export const USERS = {
  student: {
    id: 'u-student',
    email: 'student@learn.test',
    fullName: 'Sam Student',
    role: Role.Student,
  },
  instructor: {
    id: 'u-instructor',
    email: 'instructor@learn.test',
    fullName: 'Ira Instructor',
    role: Role.Instructor,
  },
  otherInstructor: {
    id: 'u-instructor-2',
    email: 'other@learn.test',
    fullName: 'Oleh Other',
    role: Role.Instructor,
  },
  admin: { id: 'u-admin', email: 'admin@learn.test', fullName: 'Ada Admin', role: Role.Admin },
} as const;

/** Course ids used by tests. */
export const COURSES = {
  /** Published, owned by `instructor`; student enrolled, 1 of 4 lessons completed (25%). */
  typescript: 'c-typescript',
  /** Published, owned by `instructor`; student not enrolled. */
  react: 'c-react',
  /** Draft, owned by `instructor`. */
  draft: 'c-draft',
  /** Published, owned by `otherInstructor`. */
  foreign: 'c-foreign',
} as const;

const CREATED_AT = '2026-09-01T09:00:00.000Z';

interface CourseSeed {
  id: string;
  title: string;
  status: CourseStatus;
  instructor: { id: string; fullName: string };
  modules: { title: string; lessons: string[] }[];
}

const COURSE_SEEDS: CourseSeed[] = [
  {
    id: COURSES.typescript,
    title: 'TypeScript Fundamentals',
    status: CourseStatus.Published,
    instructor: USERS.instructor,
    modules: [
      { title: 'Basics', lessons: ['Types', 'Functions'] },
      { title: 'Advanced', lessons: ['Generics', 'Narrowing'] },
    ],
  },
  {
    id: COURSES.react,
    title: 'React in Practice',
    status: CourseStatus.Published,
    instructor: USERS.instructor,
    modules: [{ title: 'Components', lessons: ['JSX', 'State'] }],
  },
  {
    id: COURSES.draft,
    title: 'Draft Course',
    status: CourseStatus.Draft,
    instructor: USERS.instructor,
    modules: [{ title: 'Intro', lessons: ['Welcome'] }],
  },
  {
    id: COURSES.foreign,
    title: 'Databases 101',
    status: CourseStatus.Published,
    instructor: USERS.otherInstructor,
    modules: [{ title: 'SQL', lessons: ['Select'] }],
  },
];

/** Lesson id: `${courseId}-l${moduleIndex + 1}${lessonIndex + 1}`, e.g. `c-typescript-l12`. */
export function lessonId(courseId: string, module: number, lesson: number): string {
  return `${courseId}-l${module}${lesson}`;
}

function buildCatalog(): { courses: CourseDetailsDto[]; lessons: DbLesson[] } {
  const lessons: DbLesson[] = [];
  const courses = COURSE_SEEDS.map((seed): CourseDetailsDto => {
    const modules = seed.modules.map((module, mi) => {
      const moduleId = `${seed.id}-m${mi + 1}`;
      return {
        id: moduleId,
        title: module.title,
        position: mi + 1,
        lessons: module.lessons.map((title, li) => {
          const lesson: DbLesson = {
            id: lessonId(seed.id, mi + 1, li + 1),
            courseId: seed.id,
            moduleId,
            title,
            type: li % 2 === 0 ? LessonType.Text : LessonType.Video,
            content: `Content of “${title}”.`,
            videoUrl: li % 2 === 0 ? null : `https://video.learn.test/${seed.id}-${li + 1}`,
            position: li + 1,
            durationMin: 10,
          };
          lessons.push(lesson);
          return {
            id: lesson.id,
            title: lesson.title,
            type: lesson.type,
            position: lesson.position,
            durationMin: lesson.durationMin,
          };
        }),
      };
    });
    return {
      id: seed.id,
      title: seed.title,
      description: `About ${seed.title}.`,
      status: seed.status,
      instructor: { id: seed.instructor.id, fullName: seed.instructor.fullName },
      moduleCount: modules.length,
      lessonCount: modules.reduce((n, m) => n + m.lessons.length, 0),
      createdAt: CREATED_AT,
      modules,
    };
  });
  return { courses, lessons };
}

export const SESSIONS = {
  past: 'ls-past',
  upcoming: 'ls-upcoming',
} as const;

function createDb(): Db {
  const { courses, lessons } = buildCatalog();
  const users = Object.values(USERS).map((u) => ({
    ...u,
    createdAt: CREATED_AT,
    password: PASSWORD,
  }));
  const enrollment: DbEnrollment = {
    id: 'e-student-typescript',
    userId: USERS.student.id,
    courseId: COURSES.typescript,
    status: EnrollmentStatus.Active,
    enrolledAt: '2026-10-01T08:00:00.000Z',
    completedAt: null,
  };
  return {
    users,
    courses,
    lessons,
    enrollments: [enrollment],
    progress: new Map([
      [`${enrollment.id}:${lessonId(COURSES.typescript, 1, 1)}`, ProgressState.Completed],
    ]),
    liveSessions: [
      {
        id: SESSIONS.past,
        courseId: COURSES.typescript,
        title: 'Kick-off Q&A',
        startsAt: '2026-10-05T15:00:00.000Z',
        endsAt: '2026-10-05T16:00:00.000Z',
        status: LiveSessionStatus.Completed,
      },
      {
        id: SESSIONS.upcoming,
        courseId: COURSES.typescript,
        title: 'Generics deep dive',
        startsAt: '2026-12-01T15:00:00.000Z',
        endsAt: '2026-12-01T16:30:00.000Z',
        status: LiveSessionStatus.Scheduled,
      },
    ],
    attendance: new Set([`${SESSIONS.past}:${USERS.student.id}`]),
    notifications: [
      {
        id: 'n-1',
        userId: USERS.student.id,
        type: NotificationType.Enrolled,
        courseId: COURSES.typescript,
        courseTitle: 'TypeScript Fundamentals',
        createdAt: '2026-10-01T08:00:00.000Z',
        readAt: null,
      },
    ],
    announcements: [],
    accessTokens: new Map(),
    refreshTokens: new Map(),
    tokenCounter: 0,
  };
}

export let db: Db = createDb();

export function resetDb(): void {
  db = createDb();
}

export function issueTokens(userId: string): { accessToken: string; refreshToken: string } {
  db.tokenCounter += 1;
  const accessToken = `access-${userId}-${db.tokenCounter}`;
  const refreshToken = `refresh-${userId}-${db.tokenCounter}`;
  db.accessTokens.set(accessToken, userId);
  db.refreshTokens.set(refreshToken, userId);
  return { accessToken, refreshToken };
}

/** Simulates expiry of every access token (next request gets 401). */
export function expireAccessTokens(): void {
  db.accessTokens.clear();
}

/** Simulates revoked / expired refresh tokens (refresh fails with 401). */
export function revokeRefreshTokens(): void {
  db.refreshTokens.clear();
}

export function toMe(user: DbUser): MeDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function toEnrollmentDto(enrollment: DbEnrollment): EnrollmentDto {
  const course = db.courses.find((c) => c.id === enrollment.courseId);
  if (!course) throw new Error(`Unknown course ${enrollment.courseId}`);
  const courseLessons = db.lessons.filter((l) => l.courseId === course.id);
  const completedLessonIds = courseLessons
    .filter((l) => db.progress.get(`${enrollment.id}:${l.id}`) === ProgressState.Completed)
    .map((l) => l.id);
  const completedLessons = completedLessonIds.length;
  const totalLessons = courseLessons.length;
  const ratio = totalLessons ? completedLessons / totalLessons : 0;
  return {
    id: enrollment.id,
    courseId: course.id,
    course: { id: course.id, title: course.title, status: course.status },
    status: enrollment.status,
    enrolledAt: enrollment.enrolledAt,
    completedAt: enrollment.completedAt,
    progress: { completedLessons, totalLessons, ratio, percent: Math.round(ratio * 100) },
    completedLessonIds,
  };
}
