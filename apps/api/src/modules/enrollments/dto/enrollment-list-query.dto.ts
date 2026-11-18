import { ENROLLMENT_SORT_VALUES, type EnrollmentSort } from '@edtech/shared';
import { IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/pagination/pagination-query.dto';
import { EmptyToUndefined } from '../../../common/validation/transformers';

export class EnrollmentListQueryDto extends PaginationQueryDto {
  @EmptyToUndefined()
  @IsOptional()
  @IsIn(ENROLLMENT_SORT_VALUES)
  override sort?: EnrollmentSort = undefined;
}
