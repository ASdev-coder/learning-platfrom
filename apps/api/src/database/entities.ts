import { AnnouncementEntity } from '../modules/announcements/entities/announcement.entity';
import { RefreshTokenEntity } from '../modules/auth/entities/refresh-token.entity';
import { CourseEntity } from '../modules/catalog/entities/course.entity';
import { LessonEntity } from '../modules/catalog/entities/lesson.entity';
import { ModuleEntity } from '../modules/catalog/entities/module.entity';
import { EnrollmentEntity } from '../modules/enrollments/entities/enrollment.entity';
import { LessonProgressEntity } from '../modules/learning/entities/lesson-progress.entity';
import { AttendanceEntity } from '../modules/live-sessions/entities/attendance.entity';
import { LiveSessionEntity } from '../modules/live-sessions/entities/live-session.entity';
import { NotificationEntity } from '../modules/notifications/entities/notification.entity';
import { UserEntity } from '../modules/users/entities/user.entity';

/** Every TypeORM entity of the api. Used by data-source.ts (Nest, CLI, seed, e2e). */
export const ENTITIES = [
  UserEntity,
  RefreshTokenEntity,
  CourseEntity,
  ModuleEntity,
  LessonEntity,
  EnrollmentEntity,
  LessonProgressEntity,
  LiveSessionEntity,
  AttendanceEntity,
  NotificationEntity,
  AnnouncementEntity,
];
