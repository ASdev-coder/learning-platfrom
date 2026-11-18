import { LIVE_SESSION_SORT_VALUES, type LiveSessionSort } from '@edtech/shared';
import { IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/pagination/pagination-query.dto';
import { EmptyToUndefined } from '../../../common/validation/transformers';

export class LiveSessionListQueryDto extends PaginationQueryDto {
  @EmptyToUndefined()
  @IsOptional()
  @IsIn(LIVE_SESSION_SORT_VALUES)
  override sort?: LiveSessionSort = undefined;
}
