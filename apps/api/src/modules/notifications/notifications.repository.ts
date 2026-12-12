import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager, IsNull } from 'typeorm';

import { type CursorPosition, cursorWhere } from '../../common/pagination/cursor';
import { NotificationEntity } from './entities/notification.entity';

export type NewNotification = Pick<
  NotificationEntity,
  'userId' | 'type' | 'courseId' | 'courseTitle'
>;

export interface FeedRequest {
  cursor?: CursorPosition;
  direction: 'before' | 'after';
  limit: number;
}

/** Query-builder code of the notifications module. */
@Injectable()
export class NotificationsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  private repo(manager: EntityManager = this.dataSource.manager) {
    return manager.getRepository(NotificationEntity);
  }

  async insert(notification: NewNotification, manager?: EntityManager): Promise<void> {
    await this.repo(manager).insert(notification);
  }

  /**
   * Notifications of the user next to the cursor: `before` walks to older rows (newest first),
   * `after` to newer rows (oldest first, so `limit` keeps the ones closest to the cursor).
   */
  findFeed(
    userId: string,
    { cursor, direction, limit }: FeedRequest,
  ): Promise<NotificationEntity[]> {
    const order = direction === 'after' ? 'ASC' : 'DESC';
    const qb = this.repo()
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId });
    if (cursor) qb.andWhere(...cursorWhere(direction, cursor, 'notifications', 'notification'));
    return qb
      .orderBy('notification.createdAt', order)
      .addOrderBy('notification.id', order)
      .take(limit)
      .getMany();
  }

  /** Marks unread notifications of the user up to the cursor (inclusive) as read. */
  async markReadUpTo(userId: string, upTo: CursorPosition): Promise<void> {
    await this.repo()
      .createQueryBuilder()
      .update()
      .set({ readAt: () => 'now()' })
      .where('user_id = :userId', { userId })
      .andWhere('read_at IS NULL')
      .andWhere(...cursorWhere('upTo', upTo, 'notifications'))
      .execute();
  }

  countUnread(userId: string): Promise<number> {
    return this.repo().countBy({ userId, readAt: IsNull() });
  }
}
