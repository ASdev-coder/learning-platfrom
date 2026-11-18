import { ACCESS, API_ROUTE_PATTERNS, type CourseActivityPageDto } from '@edtech/shared';
import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { type AuthUser } from '../../common/types/auth-user';
import { ActivityService } from './activity.service';
import { CourseActivityQueryDto } from './dto/course-activity-query.dto';

@Controller()
export class ActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Roles(ACCESS.activity.view)
  @Get(API_ROUTE_PATTERNS.courses.activity)
  listActivity(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) courseId: string,
    @Query() query: CourseActivityQueryDto,
  ): Promise<CourseActivityPageDto> {
    return this.activity.listActivity(user, courseId, query);
  }
}
