import { type NotificationDto, NotificationType } from '@edtech/shared';

/** Text shown in the feed and in the "new notification" toast. */
export function notificationText({ type, courseTitle }: NotificationDto): string {
  switch (type) {
    case NotificationType.Enrolled:
      return `You enrolled in “${courseTitle}”`;
    case NotificationType.CourseCompleted:
      return `You completed “${courseTitle}”. Well done!`;
  }
}
