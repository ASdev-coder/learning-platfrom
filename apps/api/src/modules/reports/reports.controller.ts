import { ACCESS, API_ROUTE_PATTERNS, type CourseReportDto } from '@edtech/shared';
import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CacheFor } from '../../common/http/cache-control.interceptor';
import { type AuthUser } from '../../common/types/auth-user';
import { ReportsService } from './reports.service';

const REPORT_CACHE_SECONDS = 60;

@Controller()
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Roles(ACCESS.reports.view)
  @CacheFor(REPORT_CACHE_SECONDS)
  @Get(API_ROUTE_PATTERNS.courses.report)
  getCourseReport(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) courseId: string,
  ): Promise<CourseReportDto> {
    return this.reports.getCourseReport(user, courseId);
  }
}
