/**
 * `pnpm seed`: runs after `migration:run` (see package.json), wipes all tables and inserts
 * deterministic data (fixed faker seed). Safe to run repeatedly.
 */
import 'reflect-metadata';

import {
  CourseStatus,
  EnrollmentStatus,
  LessonType,
  LiveSessionStatus,
  NotificationType,
  ProgressState,
  Role,
} from '@edtech/shared';
import { faker } from '@faker-js/faker';
import * as bcrypt from 'bcrypt';
import { type DataSource, type EntityManager } from 'typeorm';

import { AnnouncementEntity } from '../../modules/announcements/entities/announcement.entity';
import { CourseEntity } from '../../modules/catalog/entities/course.entity';
import { LessonEntity } from '../../modules/catalog/entities/lesson.entity';
import { ModuleEntity } from '../../modules/catalog/entities/module.entity';
import { EnrollmentEntity } from '../../modules/enrollments/entities/enrollment.entity';
import { LessonProgressEntity } from '../../modules/learning/entities/lesson-progress.entity';
import { AttendanceEntity } from '../../modules/live-sessions/entities/attendance.entity';
import { LiveSessionEntity } from '../../modules/live-sessions/entities/live-session.entity';
import { NotificationEntity } from '../../modules/notifications/entities/notification.entity';
import { UserEntity } from '../../modules/users/entities/user.entity';
import AppDataSource from '../data-source';
import { CATALOG, type SeedModuleData } from './catalog-data';

export const SEED_PASSWORD = 'Password123!';
export const TEST_USERS = {
  student: 'student@learn.test',
  instructor: 'instructor@learn.test',
  admin: 'admin@learn.test',
} as const;

const FAKER_SEED = 20261111;
const MODULES_PER_COURSE = 3;
const LESSONS_PER_MODULE = 4;
const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

/** [instructor index, status] per course in CATALOG; instructor 0 is instructor@learn.test. */
const COURSE_PLAN: [number, CourseStatus][] = [
  [0, CourseStatus.Published],
  [0, CourseStatus.Published],
  [0, CourseStatus.Draft],
  [1, CourseStatus.Published],
  [1, CourseStatus.Published],
  [2, CourseStatus.Published],
  [2, CourseStatus.Published],
  [1, CourseStatus.Archived],
];

interface SeedCourse {
  course: CourseEntity;
  lessons: LessonEntity[];
}

function user(email: string, fullName: string, role: Role, passwordHash: string): UserEntity {
  return Object.assign(new UserEntity(), {
    id: faker.string.uuid(),
    email,
    fullName,
    role,
    passwordHash,
    createdAt: faker.date.past({ years: 1, refDate: startOfToday() }),
  });
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** Courses whose text lessons carry links (the notifications repro course is not among them). */
const LINKED_COURSES = new Set([0, 1, 5, 6]);

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Reference links of a text lesson: 3 in module 1, 2 in module 2, a bare link in module 3. */
function textLessonContent(body: string, topic: string, moduleNumber: number): string {
  const base = `https://docs.fake.learn.test/${slugify(topic)}`;
  if (moduleNumber === 1) {
    return `${body}\n\nFurther reading:\n${base}/guide\n${base}/examples\n${base}/cheatsheet`;
  }
  if (moduleNumber === 2) {
    return `${body}\n\nFurther reading:\n${base}/guide\n${base}/examples`;
  }
  return `${base}/material`;
}

function lessonContent(
  type: LessonType,
  lessonTitle: string,
  module: SeedModuleData,
  courseTitle: string,
  linked: boolean,
  moduleNumber: number,
): string {
  const topic = lessonTitle.replace(/^Quiz: /, '');
  if (type === LessonType.Quiz) {
    const [first, second, third] = module.lessons;
    return [
      `This quiz checks what you learned in "${module.title}". Answer each question in your own words, then compare your answers with the lessons of the module.`,
      [
        `1. What problem does "${first}" solve, and when would you apply it?`,
        `2. Describe one common mistake related to "${second}" and how to avoid it.`,
        `3. How would you use "${third}" in a project you are working on?`,
      ].join('\n'),
    ].join('\n\n');
  }
  const body = [
    `This lesson of "${courseTitle}" covers "${topic}". It is part of the "${module.title}" module and builds on the lessons before it.`,
    `We start with the core idea and a small example, then walk through the typical mistakes and how to avoid them. By the end you should be able to apply what you learned about "${topic}" in your own code.`,
    `Take notes as you go and try the examples yourself: short practice right after the lesson helps the material stick.`,
  ].join('\n\n');
  if (type === LessonType.Video) {
    return `Video: https://video.fake.learn.test/${faker.string.alphanumeric(11)}\n\n${body}`;
  }
  return linked ? textLessonContent(body, topic, moduleNumber) : body;
}

async function truncateAll(manager: EntityManager, dataSource: DataSource): Promise<void> {
  const tables = dataSource.entityMetadatas.map((m) => `"${m.tableName}"`).join(', ');
  await manager.query(`TRUNCATE TABLE ${tables} RESTART IDENTITY CASCADE`);
}

export async function seed(dataSource: DataSource): Promise<void> {
  faker.seed(FAKER_SEED);
  const today = startOfToday();
  const now = new Date();
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  await dataSource.transaction(async (manager) => {
    await truncateAll(manager, dataSource);

    // ---- users: 1 admin, 3 instructors, 30 students ----
    const admin = user(TEST_USERS.admin, 'Ada Admin', Role.Admin, passwordHash);
    const instructors = [
      user(TEST_USERS.instructor, 'Ivan Instructor', Role.Instructor, passwordHash),
      ...Array.from({ length: 2 }, (_, i) =>
        user(
          `instructor${i + 2}@learn.test`,
          faker.person.fullName(),
          Role.Instructor,
          passwordHash,
        ),
      ),
    ];
    const students = [
      user(TEST_USERS.student, 'Sam Student', Role.Student, passwordHash),
      ...Array.from({ length: 29 }, (_, i) =>
        user(`student${i + 2}@learn.test`, faker.person.fullName(), Role.Student, passwordHash),
      ),
    ];
    await manager.insert(UserEntity, [admin, ...instructors, ...students]);

    // ---- courses x 3 modules x 4 lessons ----
    const courses: SeedCourse[] = [];
    const lessonTypes = [LessonType.Video, LessonType.Text, LessonType.Video, LessonType.Quiz];
    for (const [index, [instructorIndex, status]] of COURSE_PLAN.entries()) {
      const data = CATALOG[index];
      if (!data) throw new Error(`No catalog data for course #${index}`);
      const course = Object.assign(new CourseEntity(), {
        id: faker.string.uuid(),
        title: data.title,
        description: data.description,
        status,
        instructorId: instructors[instructorIndex]?.id,
        createdAt: new Date(today.getTime() - (120 - index * 7) * DAY),
      });
      const modules: ModuleEntity[] = [];
      const lessons: LessonEntity[] = [];
      for (let m = 1; m <= MODULES_PER_COURSE; m++) {
        const moduleData = data.modules[m - 1];
        if (!moduleData) throw new Error(`No catalog data for module ${m} of "${data.title}"`);
        const module = Object.assign(new ModuleEntity(), {
          id: faker.string.uuid(),
          courseId: course.id,
          title: `${m}. ${moduleData.title}`,
          position: m,
        });
        modules.push(module);
        for (let l = 1; l <= LESSONS_PER_MODULE; l++) {
          const type = lessonTypes[(l - 1) % lessonTypes.length] ?? LessonType.Text;
          const title = moduleData.lessons[l - 1] ?? `Lesson ${l}`;
          lessons.push(
            Object.assign(new LessonEntity(), {
              id: faker.string.uuid(),
              moduleId: module.id,
              title,
              type,
              content: lessonContent(
                type,
                title,
                moduleData,
                data.title,
                LINKED_COURSES.has(index),
                m,
              ),
              position: l,
              durationMin: faker.number.int({ min: 5, max: 30 }),
            }),
          );
        }
      }
      await manager.insert(CourseEntity, course);
      await manager.insert(ModuleEntity, modules);
      await manager.insert(LessonEntity, lessons);
      courses.push({ course, lessons });
    }

    // ---- enrollments with partial progress ----
    const published = courses.filter((c) => c.course.status === CourseStatus.Published);
    const enrollments: EnrollmentEntity[] = [];
    const progress: LessonProgressEntity[] = [];

    const enroll = (student: UserEntity, target: SeedCourse, completedLessons: number) => {
      const total = target.lessons.length;
      const done = Math.min(completedLessons, total);
      const enrolledAt = new Date(today.getTime() - faker.number.int({ min: 20, max: 60 }) * DAY);
      const enrollment = Object.assign(new EnrollmentEntity(), {
        id: faker.string.uuid(),
        userId: student.id,
        courseId: target.course.id,
        status: done === total ? EnrollmentStatus.Completed : EnrollmentStatus.Active,
        enrolledAt,
        completedAt: null as Date | null,
      });
      let lastCompletedAt = enrolledAt;
      target.lessons.slice(0, done).forEach((lesson, i) => {
        lastCompletedAt = new Date(enrolledAt.getTime() + (i + 1) * DAY + 2 * HOUR);
        if (lastCompletedAt > now) lastCompletedAt = new Date(now.getTime() - HOUR);
        progress.push(
          Object.assign(new LessonProgressEntity(), {
            id: faker.string.uuid(),
            enrollmentId: enrollment.id,
            lessonId: lesson.id,
            state: ProgressState.Completed,
            completedAt: lastCompletedAt,
          }),
        );
      });
      const next = target.lessons[done];
      if (next && done > 0 && faker.datatype.boolean()) {
        progress.push(
          Object.assign(new LessonProgressEntity(), {
            id: faker.string.uuid(),
            enrollmentId: enrollment.id,
            lessonId: next.id,
            state: ProgressState.InProgress,
            completedAt: null,
          }),
        );
      }
      if (enrollment.status === EnrollmentStatus.Completed)
        enrollment.completedAt = lastCompletedAt;
      enrollments.push(enrollment);
    };

    // student@learn.test: completed, partial, just started (instructor@'s two published courses first).
    const [testStudent, ...otherStudents] = students;
    const totalLessons = MODULES_PER_COURSE * LESSONS_PER_MODULE;
    if (!testStudent || published.length < 3) throw new Error('Seed plan is inconsistent');
    enroll(testStudent, published[0] as SeedCourse, totalLessons);
    enroll(testStudent, published[1] as SeedCourse, Math.floor(totalLessons / 2));
    enroll(testStudent, published[2] as SeedCourse, 1);

    // 29 other students x 2 published courses = 58 (+3 above = 61 enrollments).
    for (const student of otherStudents) {
      for (const target of faker.helpers.arrayElements(published, 2)) {
        const done = faker.helpers.weightedArrayElement([
          { weight: 2, value: 0 },
          { weight: 5, value: faker.number.int({ min: 1, max: totalLessons - 1 }) },
          { weight: 2, value: totalLessons },
        ]);
        enroll(student, target, done);
      }
    }
    await manager.insert(EnrollmentEntity, enrollments);
    await manager.insert(LessonProgressEntity, progress);

    // ---- notifications: one per enrollment and per completed course; the last 2 weeks unread ----
    const titles = new Map(courses.map(({ course }) => [course.id, course.title]));
    const notifications: NotificationEntity[] = [];
    const notification = (enrollment: EnrollmentEntity, type: NotificationType, createdAt: Date) =>
      Object.assign(new NotificationEntity(), {
        id: faker.string.uuid(),
        userId: enrollment.userId,
        type,
        courseId: enrollment.courseId,
        courseTitle: titles.get(enrollment.courseId) ?? '',
        createdAt,
        readAt: createdAt < new Date(today.getTime() - 14 * DAY) ? createdAt : null,
      });
    for (const enrollment of enrollments) {
      notifications.push(
        notification(enrollment, NotificationType.Enrolled, enrollment.enrolledAt),
      );
      if (enrollment.completedAt) {
        notifications.push(
          notification(enrollment, NotificationType.CourseCompleted, enrollment.completedAt),
        );
      }
    }
    await manager.insert(NotificationEntity, notifications);

    // ---- live sessions: 2 past (with attendance) + 2 upcoming per published course ----
    const sessions: LiveSessionEntity[] = [];
    const attendances: AttendanceEntity[] = [];
    const offsets = [
      { days: -14, hour: 15, status: LiveSessionStatus.Completed },
      { days: -7, hour: 15, status: LiveSessionStatus.Completed },
      { days: 3, hour: 15, status: LiveSessionStatus.Scheduled },
      { days: 10, hour: 17, status: LiveSessionStatus.Scheduled },
    ];
    for (const { course } of published) {
      const enrolled = enrollments.filter((e) => e.courseId === course.id);
      offsets.forEach(({ days, hour, status }, i) => {
        const startsAt = new Date(today.getTime() + days * DAY + hour * HOUR);
        const session = Object.assign(new LiveSessionEntity(), {
          id: faker.string.uuid(),
          courseId: course.id,
          title: `${course.title}: live Q&A #${i + 1}`,
          startsAt,
          endsAt: new Date(startsAt.getTime() + HOUR),
          status,
          providerRoomId: `fake-room-${faker.string.alphanumeric(10).toLowerCase()}`,
        });
        sessions.push(session);
        if (status !== LiveSessionStatus.Completed) return;
        for (const enrollment of enrolled) {
          const attends =
            enrollment.userId === testStudent.id || faker.number.float({ min: 0, max: 1 }) < 0.6;
          if (!attends) continue;
          attendances.push(
            Object.assign(new AttendanceEntity(), {
              id: faker.string.uuid(),
              sessionId: session.id,
              userId: enrollment.userId,
              joinedAt: new Date(
                startsAt.getTime() + faker.number.int({ min: 0, max: 10 }) * 60_000,
              ),
            }),
          );
        }
      });
    }
    await manager.insert(LiveSessionEntity, sessions);
    await manager.insert(AttendanceEntity, attendances);

    // ---- announcements: on instructor@'s published courses; two change state shortly after seeding ----
    const [typescriptCourse, reactCourse] = published as [SeedCourse, SeedCourse];
    const announcementPlan: [SeedCourse, string, string, number, number | null][] = [
      [
        typescriptCourse,
        'Welcome to the course',
        'Start with the first module and post questions in the course chat. We review them every Friday.',
        -14 * DAY,
        null,
      ],
      [
        typescriptCourse,
        'Office hours this week',
        'Drop in to the open office hours and bring your questions about the Modeling Data module.',
        -2 * DAY,
        25 * MINUTE,
      ],
      [
        typescriptCourse,
        'Spring cohort registration is closed',
        'Registration for the spring cohort ended last week. Thanks to everyone who signed up.',
        -30 * DAY,
        -10 * DAY,
      ],
      [
        reactCourse,
        'Deadline for the final project has changed',
        'The final project is now due one week later than planned. The new date is in the course schedule.',
        25 * MINUTE,
        null,
      ],
      [
        reactCourse,
        'Project reviews start next month',
        'Each student gets a 20-minute review slot. Slots are published a week before the reviews.',
        7 * DAY,
        null,
      ],
      [
        reactCourse,
        'Pick a topic for your final project',
        'Choose a topic by the end of the week and write it down in the course chat.',
        -5 * DAY,
        null,
      ],
    ];
    const announcements = announcementPlan.map(
      ([{ course }, title, body, publishOffset, expiresOffset]) =>
        Object.assign(new AnnouncementEntity(), {
          id: faker.string.uuid(),
          courseId: course.id,
          title,
          body,
          publishAt: new Date(now.getTime() + publishOffset),
          expiresAt: expiresOffset === null ? null : new Date(now.getTime() + expiresOffset),
          createdAt: new Date(now.getTime() + Math.min(publishOffset, -HOUR)),
        }),
    );
    await manager.insert(AnnouncementEntity, announcements);

    console.log(
      [
        'Seed complete:',
        `  users: ${1 + instructors.length + students.length} (1 admin, ${instructors.length} instructors, ${students.length} students)`,
        `  courses: ${courses.length} (${published.length} published), lessons: ${courses.length * totalLessons}`,
        `  enrollments: ${enrollments.length} (${enrollments.filter((e) => e.status === EnrollmentStatus.Completed).length} completed), lesson progress rows: ${progress.length}`,
        `  live sessions: ${sessions.length}, attendances: ${attendances.length}`,
        `  notifications: ${notifications.length}`,
        `  announcements: ${announcements.length}`,
        `  test users (password ${SEED_PASSWORD}): ${Object.values(TEST_USERS).join(', ')}`,
      ].join('\n'),
    );
  });
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  try {
    await seed(AppDataSource);
  } finally {
    await AppDataSource.destroy();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
