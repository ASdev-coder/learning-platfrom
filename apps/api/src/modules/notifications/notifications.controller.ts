import {
  ACCESS,
  API_ROUTE_PATTERNS,
  type NotificationFeedDto,
  type UnreadCountDto,
} from '@edtech/shared';
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { type AuthUser } from '../../common/types/auth-user';
import { MarkNotificationsReadDto } from './dto/mark-notifications-read.dto';
import { NotificationFeedQueryDto } from './dto/notification-feed-query.dto';
import { NotificationsService } from './notifications.service';

const routes = API_ROUTE_PATTERNS.me;

@Controller()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Roles(ACCESS.notifications.list)
  @Get(routes.notifications)
  feed(
    @CurrentUser() user: AuthUser,
    @Query() query: NotificationFeedQueryDto,
  ): Promise<NotificationFeedDto> {
    return this.notifications.feed(user, query);
  }

  @Roles(ACCESS.notifications.list)
  @Get(routes.notificationsUnreadCount)
  unreadCount(@CurrentUser() user: AuthUser): Promise<UnreadCountDto> {
    return this.notifications.unreadCount(user);
  }

  /** Returns the unread count left after marking. */
  @Roles(ACCESS.notifications.markRead)
  @Post(routes.notificationsRead)
  @HttpCode(HttpStatus.OK)
  markRead(
    @CurrentUser() user: AuthUser,
    @Body() body: MarkNotificationsReadDto,
  ): Promise<UnreadCountDto> {
    return this.notifications.markRead(user, body.upTo);
  }
}
