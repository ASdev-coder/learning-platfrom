import { type AnnouncementDto } from '@edtech/shared';

import { announcementStateAt } from './announcement-state';
import { type AnnouncementEntity } from './entities/announcement.entity';

export function toAnnouncementDto(announcement: AnnouncementEntity, now: Date): AnnouncementDto {
  return {
    id: announcement.id,
    courseId: announcement.courseId,
    title: announcement.title,
    body: announcement.body,
    publishAt: announcement.publishAt.toISOString(),
    expiresAt: announcement.expiresAt?.toISOString() ?? null,
    createdAt: announcement.createdAt.toISOString(),
    state: announcementStateAt(announcement, now),
  };
}
