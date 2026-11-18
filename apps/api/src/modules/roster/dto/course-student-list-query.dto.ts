import {
  COURSE_STUDENT_SORT_VALUES,
  type CourseStudentListQuery,
  type CourseStudentSort,
  PAGINATION,
} from '@edtech/shared';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { EmptyToUndefined, Trim } from '../../../common/validation/transformers';

export class CourseStudentListQueryDto implements CourseStudentListQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = PAGINATION.defaultPage;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGINATION.maxPageSize)
  pageSize: number = PAGINATION.defaultPageSize;

  @EmptyToUndefined()
  @IsOptional()
  @IsIn(COURSE_STUDENT_SORT_VALUES)
  sort?: CourseStudentSort = undefined;

  @EmptyToUndefined()
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;
}
