import { ANNOUNCEMENT, type CreateAnnouncementRequest } from '@edtech/shared';
import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import { EmptyToUndefined, Trim } from '../../../common/validation/transformers';

export class CreateAnnouncementDto implements CreateAnnouncementRequest {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(ANNOUNCEMENT.titleMaxLength)
  title!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(ANNOUNCEMENT.bodyMaxLength)
  body!: string;

  /** Defaults to the moment of posting. */
  @EmptyToUndefined()
  @IsOptional()
  @IsDateString()
  publishAt?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
