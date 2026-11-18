import { ProgressState, type UpdateProgressRequest } from '@edtech/shared';
import { IsEnum } from 'class-validator';

export class UpdateProgressDto implements UpdateProgressRequest {
  @IsEnum(ProgressState)
  state!: ProgressState;
}
