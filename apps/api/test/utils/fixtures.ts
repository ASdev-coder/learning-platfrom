import {
  CourseStatus,
  EnrollmentStatus,
  LessonType,
  LiveSessionStatus,
  Role,
} from '@edtech/shared';
import * as bcrypt from 'bcrypt';
import { type DataSource } from 'typeorm';

import { CourseEntity } from '../../src/modules/catalog/entities/course.entity';
import { LessonEntity } from '../../src/modules/catalog/entities/lesson.entity';
import { ModuleEntity } from '../../src/modules/catalog/entities/module.entity';
import { EnrollmentEntity } from '../../src/modules/enrollments/entities/enrollment.entity';
import { LiveSessionEntity } from '../../src/modules/live-sessions/entities/live-session.entity';
import { UserEntity } from '../../src/modules/users/entities/user.entity';
import { TEST_PASSWORD } from './test-app';

export const EMAILS = {
  student: 'student@learn.test',
  student2: 'student2@learn.test',
  instructor: 'instructor@learn.test',
  instructor2: 'instructor2@learn.test',
  admin: 'admin@learn.test',
} as const;

export interface FixtureCourse {
  course: CourseEntity;
  lessons: LessonEntity[];
}

export interface Fixtures {
  users: Record<keyof typeof EMAILS, UserEntity>;
  courses: {
    /** published, by `instructor`, 2 modules x 2 lessons; `student2` enrolled, `student` not. */
    own: FixtureCourse;
    /** published, by `instructor2`, 1 lesson; `student` enrolled (active). */
    other: FixtureCourse;
    /** draft, by `instructor`. */
    draft: FixtureCourse;
    /** archived, by `instructor2`. */
    archived: FixtureCourse;
  };
  sessions: {
    ownUpcoming: LiveSessionEntity;
    ownPast: LiveSessionEntity;
    otherUpcoming: LiveSessionEntity;
  };
}

const DAY = 24 * 60 * 60 * 1000;

/** Wipes every table and inserts a small, fully known data set. */
export async function loadFixtures(dataSource: DataSource): Promise<Fixtures> {
  const tables = dataSource.entityMetadatas.map((m) => `"${m.tableName}"`).join(', ');
  await dataSource.query(`TRUNCATE TABLE ${tables} RESTART IDENTITY CASCADE`);

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 4);
  const userRepo = dataSource.getRepository(UserEntity);
  const makeUser = (key: keyof typeof EMAILS, role: Role) =>
    userRepo.save(userRepo.create({ email: EMAILS[key], fullName: key, role, passwordHash }));

  const users = {
    student: await makeUser('student', Role.Student),
    student2: await makeUser('student2', Role.Student),
    instructor: await makeUser('instructor', Role.Instructor),
    instructor2: await makeUser('instructor2', Role.Instructor),
    admin: await makeUser('admin', Role.Admin),
  };

  const makeCourse = async (
    title: string,
    status: CourseStatus,
    instructor: UserEntity,
    shape: number[],
  ): Promise<FixtureCourse> => {
    const course = await dataSource
      .getRepository(CourseEntity)
      .save({ title, description: `${title} description`, status, instructorId: instructor.id });
    const lessons: LessonEntity[] = [];
    for (const [m, lessonCount] of shape.entries()) {
      const module = await dataSource
        .getRepository(ModuleEntity)
        .save({ courseId: course.id, title: `${title} module ${m + 1}`, position: m + 1 });
      for (let l = 1; l <= lessonCount; l++) {
        lessons.push(
          await dataSource.getRepository(LessonEntity).save({
            moduleId: module.id,
            title: `${title} lesson ${m + 1}.${l}`,
            type: LessonType.Text,
            content: 'Lesson content',
            position: l,
            durationMin: 10,
          }),
        );
      }
    }
    return { course, lessons };
  };

  const courses = {
    own: await makeCourse('Own Published', CourseStatus.Published, users.instructor, [2, 2]),
    other: await makeCourse('Other Published', CourseStatus.Published, users.instructor2, [1]),
    draft: await makeCourse('Own Draft', CourseStatus.Draft, users.instructor, [1]),
    archived: await makeCourse('Other Archived', CourseStatus.Archived, users.instructor2, [1]),
  };

  const enrollmentRepo = dataSource.getRepository(EnrollmentEntity);
  await enrollmentRepo.save([
    {
      userId: users.student.id,
      courseId: courses.other.course.id,
      status: EnrollmentStatus.Active,
    },
    { userId: users.student2.id, courseId: courses.own.course.id, status: EnrollmentStatus.Active },
  ]);

  const sessionRepo = dataSource.getRepository(LiveSessionEntity);
  const session = (course: CourseEntity, offsetDays: number, status: LiveSessionStatus) => {
    const startsAt = new Date(Date.now() + offsetDays * DAY);
    return sessionRepo.save({
      courseId: course.id,
      title: `${course.title} session`,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 60 * 60 * 1000),
      status,
      providerRoomId: `room-${course.id.slice(0, 8)}-${offsetDays}`,
    });
  };
  const sessions = {
    ownUpcoming: await session(courses.own.course, 2, LiveSessionStatus.Scheduled),
    ownPast: await session(courses.own.course, -2, LiveSessionStatus.Completed),
    otherUpcoming: await session(courses.other.course, 3, LiveSessionStatus.Scheduled),
  };

  return { users, courses, sessions };
}
