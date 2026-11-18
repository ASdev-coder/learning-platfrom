import { COURSE_ACTIVITY_FEED, type CourseActivityQuery, PAGINATION } from '@edtech/shared';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class CourseActivityQueryDto implements CourseActivityQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = PAGINATION.defaultPage;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(COURSE_ACTIVITY_FEED.maxPageSize)
  pageSize: number = COURSE_ACTIVITY_FEED.defaultPageSize;
}
