/**
 * `pnpm seed:preview`: adds one published course with long Markdown lessons on top of
 * `pnpm seed` (run that first): 10 modules x 8 lessons, owned by its own instructor, so data of
 * the base seed is untouched. Deterministic and safe to run repeatedly: previous data is removed first.
 */
import 'reflect-metadata';

import { CourseStatus, LessonType, Role } from '@edtech/shared';
import { faker } from '@faker-js/faker';
import * as bcrypt from 'bcrypt';
import { type DataSource, type EntityManager } from 'typeorm';

import { CourseEntity } from '../../modules/catalog/entities/course.entity';
import { LessonEntity } from '../../modules/catalog/entities/lesson.entity';
import { ModuleEntity } from '../../modules/catalog/entities/module.entity';
import { UserEntity } from '../../modules/users/entities/user.entity';
import AppDataSource from '../data-source';
import { lessonContent, PREVIEW_MODULES, quizContent } from './preview-content';
import { SEED_PASSWORD } from './seed';

export const PREVIEW_INSTRUCTOR = 'preview.instructor@learn.test';
const COURSE_TITLE = 'Building Web APIs with TypeScript';

const FAKER_SEED = 20261124;
const DAY = 24 * 60 * 60 * 1000;

async function removePrevious(manager: EntityManager): Promise<void> {
  await manager.query(
    `DELETE FROM courses WHERE instructor_id IN (SELECT id FROM users WHERE email = $1)`,
    [PREVIEW_INSTRUCTOR],
  );
  await manager.query(`DELETE FROM users WHERE email = $1`, [PREVIEW_INSTRUCTOR]);
}

export async function seedPreview(dataSource: DataSource): Promise<void> {
  faker.seed(FAKER_SEED);
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  await dataSource.transaction(async (manager) => {
    await removePrevious(manager);

    const instructor = Object.assign(new UserEntity(), {
      id: faker.string.uuid(),
      email: PREVIEW_INSTRUCTOR,
      fullName: 'Paula Preview',
      role: Role.Instructor,
      passwordHash,
      createdAt: new Date(today.getTime() - 300 * DAY),
    });
    await manager.insert(UserEntity, instructor);

    const course = Object.assign(new CourseEntity(), {
      id: faker.string.uuid(),
      title: COURSE_TITLE,
      description:
        'A practical course on designing, building and shipping HTTP APIs with TypeScript, NestJS and PostgreSQL: from the first route to production.',
      status: CourseStatus.Published,
      instructorId: instructor.id,
      createdAt: new Date(today.getTime() - 60 * DAY),
    });
    await manager.insert(CourseEntity, course);

    const lessonTypes = [LessonType.Text, LessonType.Video, LessonType.Text];
    let lessonCount = 0;
    let contentLength = 0;
    for (const [m, data] of PREVIEW_MODULES.entries()) {
      const module = Object.assign(new ModuleEntity(), {
        id: faker.string.uuid(),
        courseId: course.id,
        title: data.title,
        position: m + 1,
      });
      await manager.insert(ModuleEntity, module);

      const lessons = data.lessons.map((title, l) => {
        const quiz = title.startsWith('Quiz:');
        const durationMin = quiz ? 10 : faker.number.int({ min: 8, max: 35 });
        return Object.assign(new LessonEntity(), {
          id: faker.string.uuid(),
          moduleId: module.id,
          title,
          type: quiz ? LessonType.Quiz : (lessonTypes[l % lessonTypes.length] ?? LessonType.Text),
          content: quiz ? quizContent(faker, data) : lessonContent(faker, data, title, durationMin),
          position: l + 1,
          durationMin,
        });
      });
      await manager.insert(LessonEntity, lessons);
      lessonCount += lessons.length;
      contentLength += lessons.reduce((n, lesson) => n + lesson.content.length, 0);
    }

    console.log(
      [
        'Preview seed complete:',
        `  course: "${COURSE_TITLE}" (${course.id})`,
        `  ${PREVIEW_MODULES.length} modules, ${lessonCount} lessons, ${Math.round(contentLength / 1024)} KB of Markdown`,
        `  sign in as ${PREVIEW_INSTRUCTOR} or any seeded user (password ${SEED_PASSWORD})`,
      ].join('\n'),
    );
  });
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  try {
    await seedPreview(AppDataSource);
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
