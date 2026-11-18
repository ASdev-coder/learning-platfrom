import {
  type NotificationFeedDto,
  type NotificationType,
  type UnreadCountDto,
} from '@edtech/shared';
import { BadRequestException, Injectable } from '@nestjs/common';
import { type EntityManager } from 'typeorm';

import { decodeCursor } from '../../common/pagination/cursor';
import { type AuthUser } from '../../common/types/auth-user';
import { type CourseEntity } from '../catalog/entities/course.entity';
import { type NotificationFeedQueryDto } from './dto/notification-feed-query.dto';
import { toNotificationDto } from './notifications.mapper';
import { NotificationsRepository } from './notifications.repository';

@Injectable()
export class NotificationsService {
  constructor(private readonly repository: NotificationsRepository) {}

  /** Newest first. Without a cursor: the latest page; `before`: older page; `after`: new ones. */
  async feed(user: AuthUser, query: NotificationFeedQueryDto): Promise<NotificationFeedDto> {
    if (query.before && query.after) {
      throw new BadRequestException('Pass either before or after, not both');
    }
    const direction = query.after ? 'after' : 'before';
    const raw = query.after ?? query.before;
    const rows = await this.repository.findFeed(user.id, {
      cursor: raw ? decodeCursor(raw) : undefined,
      direction,
      limit: query.limit + 1,
    });
    const page = rows.slice(0, query.limit);
    if (direction === 'after') page.reverse();
    return { items: page.map(toNotificationDto), hasMore: rows.length > query.limit };
  }

  async markRead(user: AuthUser, upTo: string): Promise<UnreadCountDto> {
    await this.repository.markReadUpTo(user.id, decodeCursor(upTo));
    return this.unreadCount(user);
  }

  async unreadCount(user: AuthUser): Promise<UnreadCountDto> {
    return { count: await this.repository.countUnread(user.id) };
  }

  // ---- used by other modules (enrollments, learning) ----

  /** Records an event for the user; pass the caller's `manager` to write in its transaction. */
  notify(
    userId: string,
    type: NotificationType,
    course: Pick<CourseEntity, 'id' | 'title'>,
    manager?: EntityManager,
  ): Promise<void> {
    return this.repository.insert(
      { userId, type, courseId: course.id, courseTitle: course.title },
      manager,
    );
  }
}
