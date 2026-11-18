import {
  ACCESS,
  API_ROUTE_PATTERNS,
  type LessonDto,
  type UpdateProgressResponse,
} from '@edtech/shared';
import { Body, Controller, Get, Param, ParseUUIDPipe, Put } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { type AuthUser } from '../../common/types/auth-user';
import { UpdateProgressDto } from './dto/update-progress.dto';
import { LearningService } from './learning.service';

const routes = API_ROUTE_PATTERNS.lessons;

@Controller()
export class LearningController {
  constructor(private readonly learning: LearningService) {}

  @Roles(ACCESS.lessons.view)
  @Get(routes.details)
  getLesson(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LessonDto> {
    return this.learning.getLesson(user, id);
  }

  @Roles(ACCESS.lessons.updateProgress)
  @Put(routes.progress)
  updateProgress(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateProgressDto,
  ): Promise<UpdateProgressResponse> {
    return this.learning.updateProgress(user, id, body.state);
  }
}
