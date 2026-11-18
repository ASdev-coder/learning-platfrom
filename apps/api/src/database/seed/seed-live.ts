/**
 * `pnpm seed:live`: adds a cohort course with a busy live-session schedule on top of `pnpm seed`
 * (run that first). Session times are relative to the moment the seed runs: a few sessions are
 * live right away, several start within the next minutes, the rest spread over two weeks.
 * Owned by its own instructor, so data of the base seed is untouched. Deterministic and safe to
 * run repeatedly: previous data is removed first, so re-running it also refreshes the times.
 */
import 'reflect-metadata';

import {
  CourseStatus,
  EnrollmentStatus,
  LessonType,
  LiveSessionStatus,
  Role,
} from '@edtech/shared';
import { faker } from '@faker-js/faker';
import * as bcrypt from 'bcrypt';
import { type DataSource, type EntityManager } from 'typeorm';

import { CourseEntity } from '../../modules/catalog/entities/course.entity';
import { LessonEntity } from '../../modules/catalog/entities/lesson.entity';
import { ModuleEntity } from '../../modules/catalog/entities/module.entity';
import { EnrollmentEntity } from '../../modules/enrollments/entities/enrollment.entity';
import { AttendanceEntity } from '../../modules/live-sessions/entities/attendance.entity';
import { LiveSessionEntity } from '../../modules/live-sessions/entities/live-session.entity';
import { UserEntity } from '../../modules/users/entities/user.entity';
import AppDataSource from '../data-source';
import { SEED_PASSWORD } from './seed';

export const LIVE_INSTRUCTOR = 'live.instructor@learn.test';
export const LIVE_STUDENT = 'live.student@learn.test';
const COHORT_DOMAIN = 'live.learn.test';
const COURSE_TITLE = 'Full-Stack Cohort: Live Track';

const FAKER_SEED = 20261113;
const COHORT = 24;
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const TOPICS = [
  'Morning stand-up',
  'Pair programming: REST endpoints',
  'Code review clinic',
  'Database modelling workshop',
  'Office hours',
  'Testing strategies Q&A',
  'Frontend state management',
  'Deploying with containers',
  'Debugging session',
  'Accessibility walkthrough',
  'Performance profiling lab',
  'Career talk: first job in tech',
  'Mock interview practice',
  'Project demo day',
  'Security basics',
  'Refactoring kata',
];

/**
 * Start offset from now and duration, in minutes. Order: past, live now, starting soon, later
 * today, then two sessions a day over the next ten days.
 */
interface SlotPlan {
  startMin: number;
  durationMin: number;
  status: LiveSessionStatus;
}

function buildPlan(now: Date): SlotPlan[] {
  const plan: SlotPlan[] = [];
  for (let day = 8; day >= 1; day--) {
    plan.push({
      startMin: -day * 24 * 60 - 120,
      durationMin: 60,
      status: LiveSessionStatus.Completed,
    });
  }
  for (const [startMin, durationMin] of [
    [-75, 180],
    [-40, 150],
    [-15, 120],
  ] as const) {
    plan.push({ startMin, durationMin, status: LiveSessionStatus.Live });
  }
  for (const startMin of [3, 8, 14, 22, 35, 50, 120, 210, 300]) {
    plan.push({ startMin, durationMin: 60, status: LiveSessionStatus.Scheduled });
  }
  const startOfToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const minutesFromNow = (at: number) => Math.round((at - now.getTime()) / MINUTE);
  for (let day = 1; day <= 10; day++) {
    for (const hour of [9, 16]) {
      plan.push({
        startMin: minutesFromNow(startOfToday + day * DAY + hour * HOUR),
        durationMin: 90,
        status:
          (day === 3 && hour === 16) || day === 7
            ? LiveSessionStatus.Cancelled
            : LiveSessionStatus.Scheduled,
      });
    }
  }
  return plan;
}

async function removePrevious(manager: EntityManager): Promise<void> {
  await manager.query(
    `DELETE FROM courses WHERE instructor_id IN (SELECT id FROM users WHERE email = $1)`,
    [LIVE_INSTRUCTOR],
  );
  await manager.query(`DELETE FROM users WHERE email IN ($1, $2) OR email LIKE $3`, [
    LIVE_INSTRUCTOR,
    LIVE_STUDENT,
    `%@${COHORT_DOMAIN}`,
  ]);
}

export async function seedLive(dataSource: DataSource): Promise<void> {
  faker.seed(FAKER_SEED);
  const now = new Date(Math.floor(Date.now() / MINUTE) * MINUTE);
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  await dataSource.transaction(async (manager) => {
    await removePrevious(manager);

    const person = (email: string, fullName: string, role: Role) =>
      Object.assign(new UserEntity(), {
        id: faker.string.uuid(),
        email,
        fullName,
        role,
        passwordHash,
        createdAt: new Date(now.getTime() - 90 * DAY),
      });
    const instructor = person(LIVE_INSTRUCTOR, 'Lena Live', Role.Instructor);
    const student = person(LIVE_STUDENT, 'Leo Learner', Role.Student);
    const cohort = Array.from({ length: COHORT }, (_, i) => {
      const fullName = faker.person.fullName();
      const local = fullName.toLowerCase().replace(/[^a-z]+/g, '.');
      return person(`${local}.${i + 1}@${COHORT_DOMAIN}`, fullName, Role.Student);
    });
    await manager.insert(UserEntity, [instructor, student, ...cohort]);

    const course = Object.assign(new CourseEntity(), {
      id: faker.string.uuid(),
      title: COURSE_TITLE,
      description:
        'A cohort course taught mostly live: daily stand-ups, workshops, pair programming and office hours.',
      status: CourseStatus.Published,
      instructorId: instructor.id,
      createdAt: new Date(now.getTime() - 30 * DAY),
    });
    await manager.insert(CourseEntity, course);
    const module = Object.assign(new ModuleEntity(), {
      id: faker.string.uuid(),
      courseId: course.id,
      title: '1. Getting started',
      position: 1,
    });
    await manager.insert(ModuleEntity, module);
    await manager.insert(
      LessonEntity,
      ['How the live track works', 'Setting up your environment', 'Joining live sessions'].map(
        (title, i) =>
          Object.assign(new LessonEntity(), {
            id: faker.string.uuid(),
            moduleId: module.id,
            title,
            type: LessonType.Text,
            content: faker.lorem.paragraphs(3, '\n\n'),
            position: i + 1,
            durationMin: 10,
          }),
      ),
    );

    const learners = [student, ...cohort];
    await manager.insert(
      EnrollmentEntity,
      learners.map((learner, i) =>
        Object.assign(new EnrollmentEntity(), {
          id: faker.string.uuid(),
          userId: learner.id,
          courseId: course.id,
          status: EnrollmentStatus.Active,
          enrolledAt: new Date(now.getTime() - 28 * DAY + i * HOUR),
          completedAt: null,
        }),
      ),
    );

    const sessions = buildPlan(now).map((slot, i) => {
      const startsAt = new Date(now.getTime() + slot.startMin * MINUTE);
      return Object.assign(new LiveSessionEntity(), {
        id: faker.string.uuid(),
        courseId: course.id,
        title: TOPICS[i % TOPICS.length] ?? 'Live session',
        startsAt,
        endsAt: new Date(startsAt.getTime() + slot.durationMin * MINUTE),
        status: slot.status,
        providerRoomId: `fake-room-${faker.string.alphanumeric(10).toLowerCase()}`,
      });
    });
    await manager.insert(LiveSessionEntity, sessions);

    // Attendance for sessions that already started; the seeded student skips a few.
    const attendances: AttendanceEntity[] = [];
    for (const [s, session] of sessions.entries()) {
      if (session.startsAt > now || session.status === LiveSessionStatus.Cancelled) continue;
      for (const [l, learner] of learners.entries()) {
        const joins = learner === student ? s % 3 !== 1 : faker.number.float() < 0.6;
        if (!joins) continue;
        attendances.push(
          Object.assign(new AttendanceEntity(), {
            id: faker.string.uuid(),
            sessionId: session.id,
            userId: learner.id,
            joinedAt: new Date(session.startsAt.getTime() + (l % 10) * MINUTE),
          }),
        );
      }
    }
    await manager.insert(AttendanceEntity, attendances);

    const live = sessions.filter((s) => s.status === LiveSessionStatus.Live).length;
    console.log(
      [
        'Live seed complete:',
        `  course: "${COURSE_TITLE}" (${course.id})`,
        `  live sessions: ${sessions.length} (${live} live now), attendances: ${attendances.length}`,
        `  sign in as ${LIVE_STUDENT} or ${LIVE_INSTRUCTOR} (password ${SEED_PASSWORD})`,
      ].join('\n'),
    );
  });
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  try {
    await seedLive(AppDataSource);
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
