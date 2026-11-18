/**
 * `pnpm seed:activity`: adds one busy published course on top of `pnpm seed` (run that first):
 * 8 modules x 6 lessons, ~6,000 students who enrolled over the last ten months, completed lessons
 * at their own pace and joined twice-weekly live sessions. Owned by its own instructor, so data
 * of the base seed is untouched. Deterministic and safe to run repeatedly: previous activity data
 * is removed first. Times are relative to the moment of the run.
 */
import 'reflect-metadata';

import {
  CourseStatus,
  EnrollmentStatus,
  LessonType,
  LiveSessionStatus,
  ProgressState,
  Role,
} from '@edtech/shared';
import { faker } from '@faker-js/faker';
import * as bcrypt from 'bcrypt';
import { type DataSource, type EntityManager } from 'typeorm';

import { CourseEntity } from '../../modules/catalog/entities/course.entity';
import { LessonEntity } from '../../modules/catalog/entities/lesson.entity';
import { ModuleEntity } from '../../modules/catalog/entities/module.entity';
import { EnrollmentEntity } from '../../modules/enrollments/entities/enrollment.entity';
import { LiveSessionEntity } from '../../modules/live-sessions/entities/live-session.entity';
import { UserEntity } from '../../modules/users/entities/user.entity';
import AppDataSource from '../data-source';
import { SEED_PASSWORD } from './seed';

export const ACTIVITY_INSTRUCTOR = 'activity.instructor@learn.test';
const STUDENT_DOMAIN = 'analytics.learn.test';
const COURSE_TITLE = 'Product Analytics in Practice';

const FAKER_SEED = 47110626;
const STUDENTS = 6000;
const COURSE_AGE_DAYS = 300;
const UPCOMING_SESSIONS = 4;
const CHUNK = 1000;
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const SESSION_EVERY = 3.5 * DAY;

const MODULES: { title: string; lessons: string[] }[] = [
  {
    title: 'Questions first',
    lessons: [
      'What product analytics is for',
      'From hunch to question',
      'North star metrics',
      'Input and output metrics',
      'Metric trees',
      'Quiz: Questions first',
    ],
  },
  {
    title: 'Tracking',
    lessons: [
      'Event design',
      'Naming conventions',
      'Properties and context',
      'Identity and sessions',
      'Tracking plans',
      'Quiz: Tracking',
    ],
  },
  {
    title: 'Funnels',
    lessons: [
      'Building a funnel',
      'Conversion windows',
      'Drop-off analysis',
      'Segmenting funnels',
      'Funnel pitfalls',
      'Quiz: Funnels',
    ],
  },
  {
    title: 'Retention',
    lessons: [
      'Cohorts',
      'Retention curves',
      'Engagement and stickiness',
      'Resurrection and churn',
      'Habit moments',
      'Quiz: Retention',
    ],
  },
  {
    title: 'Experiments',
    lessons: [
      'Hypotheses',
      'Sample size',
      'Running an A/B test',
      'Reading results',
      'Common traps',
      'Quiz: Experiments',
    ],
  },
  {
    title: 'Segmentation',
    lessons: [
      'Personas and segments',
      'Behavioural clustering',
      'Power users',
      'Lifecycle stages',
      'Account-level analytics',
      'Quiz: Segmentation',
    ],
  },
  {
    title: 'Dashboards',
    lessons: [
      'Dashboards people read',
      'Choosing a chart',
      'Annotations and context',
      'Alerts on metrics',
      'Weekly business review',
      'Quiz: Dashboards',
    ],
  },
  {
    title: 'Impact',
    lessons: [
      'Opportunity sizing',
      'Prioritisation with data',
      'Telling the story',
      'Working with engineering',
      'Analytics culture',
      'Final project',
    ],
  },
];

async function removePrevious(manager: EntityManager): Promise<void> {
  await manager.query(
    `DELETE FROM courses WHERE instructor_id IN (SELECT id FROM users WHERE email = $1)`,
    [ACTIVITY_INSTRUCTOR],
  );
  await manager.query(`DELETE FROM users WHERE email = $1 OR email LIKE $2`, [
    ACTIVITY_INSTRUCTOR,
    `%@${STUDENT_DOMAIN}`,
  ]);
}

async function insertChunked<T extends object>(
  manager: EntityManager,
  entity: new () => T,
  rows: T[],
): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK) {
    await manager.insert(entity, rows.slice(i, i + CHUNK) as never);
  }
}

function emailFor(fullName: string, index: number): string {
  const local = fullName
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .trim()
    .split(/\s+/)
    .join('.');
  return `${local}.${index + 1}@${STUDENT_DOMAIN}`;
}

export async function seedActivity(dataSource: DataSource): Promise<void> {
  faker.seed(FAKER_SEED);
  const now = new Date();
  const start = new Date(now.getTime() - COURSE_AGE_DAYS * DAY);
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  await dataSource.transaction(async (manager) => {
    await removePrevious(manager);

    const instructor = Object.assign(new UserEntity(), {
      id: faker.string.uuid(),
      email: ACTIVITY_INSTRUCTOR,
      fullName: 'Ada Activity',
      role: Role.Instructor,
      passwordHash,
      createdAt: new Date(start.getTime() - 60 * DAY),
    });
    await manager.insert(UserEntity, instructor);

    // ---- course: 8 modules x 6 lessons ----
    const course = Object.assign(new CourseEntity(), {
      id: faker.string.uuid(),
      title: COURSE_TITLE,
      description:
        'A self-paced course on answering product questions with data: tracking, funnels, retention, experiments and dashboards.',
      status: CourseStatus.Published,
      instructorId: instructor.id,
      createdAt: new Date(start.getTime() - 14 * DAY),
    });
    await manager.insert(CourseEntity, course);
    const lessonTypes = [LessonType.Video, LessonType.Text, LessonType.Video];
    for (const [m, data] of MODULES.entries()) {
      const module = Object.assign(new ModuleEntity(), {
        id: faker.string.uuid(),
        courseId: course.id,
        title: `${m + 1}. ${data.title}`,
        position: m + 1,
      });
      await manager.insert(ModuleEntity, module);
      await manager.insert(
        LessonEntity,
        data.lessons.map((title, l) =>
          Object.assign(new LessonEntity(), {
            id: faker.string.uuid(),
            moduleId: module.id,
            title,
            type: title.startsWith('Quiz:')
              ? LessonType.Quiz
              : (lessonTypes[l % lessonTypes.length] ?? LessonType.Text),
            content: faker.lorem.paragraphs(3, '\n\n'),
            position: l + 1,
            durationMin: faker.number.int({ min: 5, max: 30 }),
          }),
        ),
      );
    }
    const totalLessons = MODULES.reduce((n, m) => n + m.lessons.length, 0);

    // ---- students and enrollments; `goal` lessons at `pace` hours per lesson ----
    const students: UserEntity[] = [];
    const enrollments: EnrollmentEntity[] = [];
    const plan: { enrollmentId: string; goal: number; pace: number }[] = [];
    for (let i = 0; i < STUDENTS; i++) {
      const fullName = faker.person.fullName();
      const enrolledAt = new Date(
        start.getTime() + Math.floor(Math.sqrt(faker.number.float()) * COURSE_AGE_DAYS * DAY),
      );
      const student = Object.assign(new UserEntity(), {
        id: faker.string.uuid(),
        email: emailFor(fullName, i),
        fullName,
        role: Role.Student,
        passwordHash,
        createdAt: new Date(enrolledAt.getTime() - faker.number.int({ min: 1, max: 90 }) * DAY),
      });
      const goal = faker.helpers.weightedArrayElement([
        { weight: 1, value: faker.number.int({ min: 0, max: 3 }) },
        { weight: 5, value: faker.number.int({ min: 4, max: totalLessons - 1 }) },
        { weight: 3, value: totalLessons },
      ]);
      const pace = faker.number.int({ min: 6, max: 96 });
      const finishedAt = enrolledAt.getTime() + totalLessons * pace * HOUR;
      const cancelled = faker.number.float() < 0.04;
      const completed = !cancelled && goal === totalLessons && finishedAt <= now.getTime();
      const enrollment = Object.assign(new EnrollmentEntity(), {
        id: faker.string.uuid(),
        userId: student.id,
        courseId: course.id,
        status: cancelled
          ? EnrollmentStatus.Cancelled
          : completed
            ? EnrollmentStatus.Completed
            : EnrollmentStatus.Active,
        enrolledAt,
        completedAt: completed ? new Date(finishedAt) : null,
      });
      students.push(student);
      enrollments.push(enrollment);
      plan.push({ enrollmentId: enrollment.id, goal, pace });
    }
    await insertChunked(manager, UserEntity, students);
    await insertChunked(manager, EnrollmentEntity, enrollments);

    // ---- completed lessons up to now, generated in SQL from the plan ----
    await manager.query(
      `CREATE TEMP TABLE activity_plan (enrollment_id uuid, goal int, pace int) ON COMMIT DROP`,
    );
    for (let i = 0; i < plan.length; i += CHUNK) {
      const chunk = plan.slice(i, i + CHUNK);
      await manager.query(
        `INSERT INTO activity_plan SELECT * FROM unnest($1::uuid[], $2::int[], $3::int[])`,
        [chunk.map((p) => p.enrollmentId), chunk.map((p) => p.goal), chunk.map((p) => p.pace)],
      );
    }
    await manager.query(
      `INSERT INTO lesson_progress (id, enrollment_id, lesson_id, state, completed_at)
       SELECT md5(done.enrollment_id::text || done.lesson_id::text)::uuid,
              done.enrollment_id, done.lesson_id, $2::progress_state, done.at
       FROM (
         SELECT plan.enrollment_id, lesson.id AS lesson_id,
                e.enrolled_at + lesson.rn * plan.pace * interval '1 hour'
                  + (abs(hashtext(plan.enrollment_id::text || lesson.id::text)) % 7200)
                    * interval '1 second' AS at
         FROM activity_plan plan
         JOIN enrollments e ON e.id = plan.enrollment_id
         JOIN (
           SELECT l.id, ROW_NUMBER() OVER (ORDER BY m.position, l.position) AS rn
           FROM lessons l JOIN modules m ON m.id = l.module_id
           WHERE m.course_id = $1
         ) lesson ON lesson.rn <= plan.goal
       ) done
       WHERE done.at <= $3`,
      [course.id, ProgressState.Completed, now],
    );

    // ---- live sessions twice a week; students join a few minutes after the start ----
    const firstSession = start.getTime() + 2 * DAY;
    const pastSessions = Math.floor((now.getTime() - HOUR - firstSession) / SESSION_EVERY) + 1;
    const sessions = Array.from({ length: pastSessions + UPCOMING_SESSIONS }, (_, i) => {
      const startsAt = new Date(Math.floor((firstSession + i * SESSION_EVERY) / HOUR) * HOUR);
      return Object.assign(new LiveSessionEntity(), {
        id: faker.string.uuid(),
        courseId: course.id,
        title: `Analytics clinic #${i + 1}`,
        startsAt,
        endsAt: new Date(startsAt.getTime() + HOUR),
        status: i < pastSessions ? LiveSessionStatus.Completed : LiveSessionStatus.Scheduled,
        providerRoomId: `fake-room-${faker.string.alphanumeric(10).toLowerCase()}`,
      });
    });
    await insertChunked(manager, LiveSessionEntity, sessions);
    await manager.query(
      `INSERT INTO attendances (id, session_id, user_id, joined_at)
       SELECT md5(s.id::text || e.user_id::text)::uuid, s.id, e.user_id,
              s.starts_at + (abs(hashtext(e.user_id::text || s.id::text)) % 8) * interval '1 minute'
       FROM live_sessions s
       JOIN enrollments e ON e.course_id = s.course_id
       WHERE s.course_id = $1 AND s.status = $2
         AND e.status <> $3 AND e.enrolled_at < s.starts_at
         AND abs(hashtext(s.id::text || e.user_id::text)) % 100 < 45`,
      [course.id, LiveSessionStatus.Completed, EnrollmentStatus.Cancelled],
    );

    const [counts] = (await manager.query(
      `SELECT
         (SELECT COUNT(*) FROM lesson_progress p JOIN enrollments e ON e.id = p.enrollment_id
           WHERE e.course_id = $1)::int AS lessons,
         (SELECT COUNT(*) FROM attendances a JOIN live_sessions s ON s.id = a.session_id
           WHERE s.course_id = $1)::int AS attendances`,
      [course.id],
    )) as { lessons: number; attendances: number }[];

    console.log(
      [
        'Activity seed complete:',
        `  course: "${COURSE_TITLE}" (${course.id}), ${totalLessons} lessons`,
        `  enrollments: ${enrollments.length}, completed lessons: ${counts?.lessons}`,
        `  live sessions: ${sessions.length}, attendances: ${counts?.attendances}`,
        `  sign in as ${ACTIVITY_INSTRUCTOR} or admin@learn.test (password ${SEED_PASSWORD})`,
      ].join('\n'),
    );
  });
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  try {
    await seedActivity(AppDataSource);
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
