import { NOTIFICATION_FEED, type NotificationFeedQuery } from '@edtech/shared';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { EmptyToUndefined } from '../../../common/validation/transformers';

export class NotificationFeedQueryDto implements NotificationFeedQuery {
  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  before?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  after?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(NOTIFICATION_FEED.maxLimit)
  limit: number = NOTIFICATION_FEED.defaultLimit;
}
