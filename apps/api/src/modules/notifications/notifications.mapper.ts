import { type NotificationDto } from '@edtech/shared';

import { encodeCursor } from '../../common/pagination/cursor';
import { type NotificationEntity } from './entities/notification.entity';

export function toNotificationDto(notification: NotificationEntity): NotificationDto {
  return {
    id: notification.id,
    type: notification.type,
    courseId: notification.courseId,
    courseTitle: notification.courseTitle,
    createdAt: notification.createdAt.toISOString(),
    readAt: notification.readAt?.toISOString() ?? null,
    cursor: encodeCursor(notification),
  };
}
