import {
  ACCESS,
  API_ROUTE_PATTERNS,
  type JoinLiveSessionResponse,
  type LiveSessionDto,
  type Paginated,
} from '@edtech/shared';
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { type AuthUser } from '../../common/types/auth-user';
import { LiveSessionListQueryDto } from './dto/live-session-list-query.dto';
import { LiveSessionsService } from './live-sessions.service';

@Controller()
export class LiveSessionsController {
  constructor(private readonly liveSessions: LiveSessionsService) {}

  @Roles(ACCESS.liveSessions.list)
  @Get(API_ROUTE_PATTERNS.courses.liveSessions)
  list(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) courseId: string,
    @Query() query: LiveSessionListQueryDto,
  ): Promise<Paginated<LiveSessionDto>> {
    return this.liveSessions.listForCourse(user, courseId, query);
  }

  @Roles(ACCESS.liveSessions.join)
  @Post(API_ROUTE_PATTERNS.liveSessions.join)
  @HttpCode(HttpStatus.OK)
  join(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) sessionId: string,
  ): Promise<JoinLiveSessionResponse> {
    return this.liveSessions.join(user, sessionId);
  }
}
