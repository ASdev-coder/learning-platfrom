import { type MarkNotificationsReadRequest } from '@edtech/shared';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class MarkNotificationsReadDto implements MarkNotificationsReadRequest {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  upTo!: string;
}
