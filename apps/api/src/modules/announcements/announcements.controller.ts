import { ACCESS, type AnnouncementDto, API_ROUTE_PATTERNS, type Paginated } from '@edtech/shared';
import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { type AuthUser } from '../../common/types/auth-user';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';

const route = API_ROUTE_PATTERNS.courses.announcements;

@Controller()
export class AnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Roles(ACCESS.announcements.list)
  @Get(route)
  list(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) courseId: string,
    @Query() query: PaginationQueryDto,
  ): Promise<Paginated<AnnouncementDto>> {
    return this.announcements.list(user, courseId, query);
  }

  @Roles(ACCESS.announcements.create)
  @Post(route)
  create(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) courseId: string,
    @Body() body: CreateAnnouncementDto,
  ): Promise<AnnouncementDto> {
    return this.announcements.create(user, courseId, body);
  }
}
