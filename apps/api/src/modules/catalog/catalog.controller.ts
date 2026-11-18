import {
  ACCESS,
  API_ROUTE_PATTERNS,
  type CourseDetailsDto,
  type CourseDto,
  type Paginated,
} from '@edtech/shared';
import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CacheFor } from '../../common/http/cache-control.interceptor';
import { type AuthUser } from '../../common/types/auth-user';
import { CatalogService } from './catalog.service';
import { CourseListQueryDto } from './dto/course-list-query.dto';

const routes = API_ROUTE_PATTERNS.courses;
const COURSE_CACHE_SECONDS = 60;

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Roles(ACCESS.courses.list)
  @CacheFor(COURSE_CACHE_SECONDS)
  @Get(routes.list)
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: CourseListQueryDto,
  ): Promise<Paginated<CourseDto>> {
    return this.catalog.listCourses(user, query);
  }

  @Roles(ACCESS.courses.view)
  @CacheFor(COURSE_CACHE_SECONDS)
  @Get(routes.details)
  details(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CourseDetailsDto> {
    return this.catalog.getCourseDetails(user, id);
  }
}
