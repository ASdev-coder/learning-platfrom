/**
 * `pnpm seed:large`: adds one big archived course on top of `pnpm seed` (run that first):
 * 5 modules x 12 lessons, ~12,000 students with lesson progress and 40 live sessions with attendance.
 * Owned by its own instructor, so data of the base seed is untouched. Deterministic and safe to
 * run repeatedly: previous large data is removed first.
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

export const LARGE_INSTRUCTOR = 'perf.instructor@learn.test';
const STUDENT_DOMAIN = 'cohort.learn.test';
const COURSE_TITLE = 'Data Engineering at Scale';

const FAKER_SEED = 20261112;
const STUDENTS = 12000;
const PAST_SESSIONS = 30;
const UPCOMING_SESSIONS = 10;
const CHUNK = 1000;
const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

const MODULES: { title: string; lessons: string[] }[] = [
  {
    title: 'Foundations',
    lessons: [
      'What a data platform is for',
      'Batch and streaming',
      'Storage formats',
      'Row and column stores',
      'Partitioning basics',
      'Schemas and contracts',
      'Data modelling for analytics',
      'Slowly changing dimensions',
      'Idempotent jobs',
      'Backfills',
      'Data quality checks',
      'Quiz: Foundations',
    ],
  },
  {
    title: 'Ingestion',
    lessons: [
      'Change data capture',
      'Event logs',
      'Ingesting from APIs',
      'File drops and object storage',
      'Exactly-once delivery',
      'Late and out-of-order events',
      'Deduplication',
      'Schema evolution',
      'Dead letter queues',
      'Ingestion monitoring',
      'Cost of ingestion',
      'Quiz: Ingestion',
    ],
  },
  {
    title: 'Processing',
    lessons: [
      'Distributed joins',
      'Shuffles and skew',
      'Window functions at scale',
      'Incremental models',
      'Stateful streaming',
      'Watermarks',
      'Aggregations over time',
      'Testing transformations',
      'Query plans',
      'Caching intermediate results',
      'Resource tuning',
      'Quiz: Processing',
    ],
  },
  {
    title: 'Orchestration',
    lessons: [
      'DAGs and dependencies',
      'Scheduling strategies',
      'Retries and timeouts',
      'Sensors and triggers',
      'Parameterised runs',
      'Environments and promotion',
      'Secrets in pipelines',
      'Lineage',
      'Alerting',
      'Runbooks',
      'On-call for data',
      'Quiz: Orchestration',
    ],
  },
  {
    title: 'Serving',
    lessons: [
      'Semantic layers',
      'Metrics definitions',
      'Dashboards that last',
      'Reverse ETL',
      'Feature stores',
      'Serving low-latency queries',
      'Access control',
      'Privacy and retention',
      'Cost attribution',
      'Capacity planning',
      'Platform roadmap',
      'Quiz: Serving',
    ],
  },
];

async function removePrevious(manager: EntityManager): Promise<void> {
  await manager.query(
    `DELETE FROM courses WHERE instructor_id IN (SELECT id FROM users WHERE email = $1)`,
    [LARGE_INSTRUCTOR],
  );
  await manager.query(`DELETE FROM users WHERE email = $1 OR email LIKE $2`, [
    LARGE_INSTRUCTOR,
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

export async function seedLarge(dataSource: DataSource): Promise<void> {
  faker.seed(FAKER_SEED);
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  await dataSource.transaction(async (manager) => {
    await removePrevious(manager);

    const instructor = Object.assign(new UserEntity(), {
      id: faker.string.uuid(),
      email: LARGE_INSTRUCTOR,
      fullName: 'Petra Perf',
      role: Role.Instructor,
      passwordHash,
      createdAt: new Date(today.getTime() - 400 * DAY),
    });
    await manager.insert(UserEntity, instructor);

    // ---- course: 5 modules x 12 lessons ----
    const course = Object.assign(new CourseEntity(), {
      id: faker.string.uuid(),
      title: COURSE_TITLE,
      description:
        'A cohort course on building reliable data platforms: ingestion, processing, orchestration and serving.',
      status: CourseStatus.Archived,
      instructorId: instructor.id,
      createdAt: new Date(today.getTime() - 200 * DAY),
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
            content: faker.lorem.paragraphs(4, '\n\n'),
            position: l + 1,
            durationMin: faker.number.int({ min: 5, max: 40 }),
          }),
        ),
      );
    }

    // ---- students and enrollments; `done` = completed lessons, in course order ----
    const totalLessons = MODULES.reduce((n, m) => n + m.lessons.length, 0);
    const students: UserEntity[] = [];
    const enrollments: EnrollmentEntity[] = [];
    const plan: { enrollmentId: string; done: number; inProgress: boolean }[] = [];
    for (let i = 0; i < STUDENTS; i++) {
      const fullName = faker.person.fullName();
      const student = Object.assign(new UserEntity(), {
        id: faker.string.uuid(),
        email: emailFor(fullName, i),
        fullName,
        role: Role.Student,
        passwordHash,
        createdAt: new Date(today.getTime() - faker.number.int({ min: 190, max: 380 }) * DAY),
      });
      const done = faker.helpers.weightedArrayElement([
        { weight: 1, value: 0 },
        { weight: 6, value: faker.number.int({ min: 1, max: totalLessons - 1 }) },
        { weight: 2, value: totalLessons },
      ]);
      const cancelled = faker.number.float({ min: 0, max: 1 }) < 0.05;
      const enrolledAt = new Date(
        today.getTime() - faker.number.int({ min: 120, max: 180 }) * DAY - i * 60_000,
      );
      const enrollment = Object.assign(new EnrollmentEntity(), {
        id: faker.string.uuid(),
        userId: student.id,
        courseId: course.id,
        status: cancelled
          ? EnrollmentStatus.Cancelled
          : done === totalLessons
            ? EnrollmentStatus.Completed
            : EnrollmentStatus.Active,
        enrolledAt,
        completedAt:
          !cancelled && done === totalLessons
            ? new Date(enrolledAt.getTime() + (totalLessons + 1) * DAY)
            : null,
      });
      students.push(student);
      enrollments.push(enrollment);
      plan.push({
        enrollmentId: enrollment.id,
        done,
        inProgress: done > 0 && done < totalLessons && faker.datatype.boolean(),
      });
    }
    await insertChunked(manager, UserEntity, students);
    await insertChunked(manager, EnrollmentEntity, enrollments);

    // ---- lesson progress, generated in SQL from the plan ----
    await manager.query(
      `CREATE TEMP TABLE large_plan (enrollment_id uuid, done int, in_progress boolean) ON COMMIT DROP`,
    );
    for (let i = 0; i < plan.length; i += CHUNK) {
      const chunk = plan.slice(i, i + CHUNK);
      await manager.query(
        `INSERT INTO large_plan SELECT * FROM unnest($1::uuid[], $2::int[], $3::boolean[])`,
        [
          chunk.map((p) => p.enrollmentId),
          chunk.map((p) => p.done),
          chunk.map((p) => p.inProgress),
        ],
      );
    }
    await manager.query(
      `INSERT INTO lesson_progress (id, enrollment_id, lesson_id, state, completed_at)
       SELECT md5(plan.enrollment_id::text || lesson.id::text)::uuid,
              plan.enrollment_id,
              lesson.id,
              CASE WHEN lesson.rn <= plan.done THEN $2 ELSE $3 END::progress_state,
              CASE WHEN lesson.rn <= plan.done
                   THEN LEAST(e.enrolled_at + lesson.rn * interval '1 day' + interval '2 hours', $4)
              END
       FROM large_plan plan
       JOIN enrollments e ON e.id = plan.enrollment_id
       JOIN (
         SELECT l.id, ROW_NUMBER() OVER (ORDER BY m.position, l.position) AS rn
         FROM lessons l JOIN modules m ON m.id = l.module_id
         WHERE m.course_id = $1
       ) lesson ON lesson.rn <= plan.done + CASE WHEN plan.in_progress THEN 1 ELSE 0 END`,
      [course.id, ProgressState.Completed, ProgressState.InProgress, now],
    );

    // ---- live sessions: weekly, 30 past (with attendance) + 10 upcoming ----
    const sessions = Array.from({ length: PAST_SESSIONS + UPCOMING_SESSIONS }, (_, i) => {
      const startsAt = new Date(today.getTime() + (i - PAST_SESSIONS) * 7 * DAY + 16 * HOUR);
      return Object.assign(new LiveSessionEntity(), {
        id: faker.string.uuid(),
        courseId: course.id,
        title: `Office hours #${i + 1}`,
        startsAt,
        endsAt: new Date(startsAt.getTime() + HOUR),
        status: i < PAST_SESSIONS ? LiveSessionStatus.Completed : LiveSessionStatus.Scheduled,
        providerRoomId: `fake-room-${faker.string.alphanumeric(10).toLowerCase()}`,
      });
    });
    await manager.insert(LiveSessionEntity, sessions);
    await manager.query(
      `INSERT INTO attendances (id, session_id, user_id, joined_at)
       SELECT md5(s.id::text || e.user_id::text)::uuid, s.id, e.user_id,
              s.starts_at + (abs(hashtext(e.user_id::text)) % 10) * interval '1 minute'
       FROM live_sessions s
       JOIN enrollments e ON e.course_id = s.course_id
       WHERE s.course_id = $1 AND s.status = $2
         AND abs(hashtext(s.id::text || e.user_id::text)) % 100 < 55`,
      [course.id, LiveSessionStatus.Completed],
    );

    const [counts] = (await manager.query(
      `SELECT
         (SELECT COUNT(*) FROM lesson_progress p JOIN enrollments e ON e.id = p.enrollment_id
           WHERE e.course_id = $1)::int AS progress,
         (SELECT COUNT(*) FROM attendances a JOIN live_sessions s ON s.id = a.session_id
           WHERE s.course_id = $1)::int AS attendances`,
      [course.id],
    )) as { progress: number; attendances: number }[];

    console.log(
      [
        'Large seed complete:',
        `  course: "${COURSE_TITLE}" (${course.id}), ${totalLessons} lessons`,
        `  students: ${students.length}, lesson progress rows: ${counts?.progress}`,
        `  live sessions: ${sessions.length}, attendances: ${counts?.attendances}`,
        `  sign in as ${LARGE_INSTRUCTOR} or admin@learn.test (password ${SEED_PASSWORD})`,
      ].join('\n'),
    );
  });
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  try {
    await seedLarge(AppDataSource);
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
