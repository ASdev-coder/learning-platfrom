import {
  ACCESS,
  API_ROUTE_PATTERNS,
  type EnrollmentDto,
  type MyCourseEnrollmentDto,
  type Paginated,
} from '@edtech/shared';
import {
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { type Response } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { type AuthUser } from '../../common/types/auth-user';
import { EnrollmentListQueryDto } from './dto/enrollment-list-query.dto';
import { EnrollmentsService } from './enrollments.service';

@Controller()
export class EnrollmentsController {
  constructor(private readonly enrollments: EnrollmentsService) {}

  /** 201 for a new enrollment, 200 with the existing one on repeat. */
  @Roles(ACCESS.enrollments.create)
  @Post(API_ROUTE_PATTERNS.courses.enroll)
  async enroll(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) courseId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<EnrollmentDto> {
    const { enrollment, created } = await this.enrollments.enroll(user, courseId);
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return enrollment;
  }

  @Roles(ACCESS.enrollments.listMine)
  @Get(API_ROUTE_PATTERNS.me.enrollments)
  listMine(
    @CurrentUser() user: AuthUser,
    @Query() query: EnrollmentListQueryDto,
  ): Promise<Paginated<EnrollmentDto>> {
    return this.enrollments.listMine(user, query);
  }

  @Roles(ACCESS.enrollments.viewMine)
  @Get(API_ROUTE_PATTERNS.me.courseEnrollment)
  async findMine(
    @CurrentUser() user: AuthUser,
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ): Promise<MyCourseEnrollmentDto> {
    return { enrollment: await this.enrollments.findMine(user, courseId) };
  }
}
