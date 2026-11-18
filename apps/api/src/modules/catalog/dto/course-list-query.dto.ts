import {
  COURSE_SORT_VALUES,
  type CourseListQuery,
  type CourseSort,
  CourseStatus,
} from '@edtech/shared';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/pagination/pagination-query.dto';
import { EmptyToUndefined, Trim } from '../../../common/validation/transformers';

export class CourseListQueryDto extends PaginationQueryDto implements CourseListQuery {
  @EmptyToUndefined()
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsEnum(CourseStatus)
  status?: CourseStatus;

  @EmptyToUndefined()
  @IsOptional()
  @IsIn(COURSE_SORT_VALUES)
  override sort?: CourseSort = undefined;
}
