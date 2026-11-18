import { ACCESS, API_ROUTE_PATTERNS, type CourseStudentDto, type Paginated } from '@edtech/shared';
import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { type AuthUser } from '../../common/types/auth-user';
import { CourseStudentListQueryDto } from './dto/course-student-list-query.dto';
import { RosterService } from './roster.service';

@Controller()
export class RosterController {
  constructor(private readonly roster: RosterService) {}

  @Roles(ACCESS.roster.view)
  @Get(API_ROUTE_PATTERNS.courses.students)
  listStudents(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) courseId: string,
    @Query() query: CourseStudentListQueryDto,
  ): Promise<Paginated<CourseStudentDto>> {
    return this.roster.listStudents(user, courseId, query);
  }
}
