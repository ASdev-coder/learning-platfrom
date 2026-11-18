import { type LogoutRequest, type RefreshRequest } from '@edtech/shared';
import { IsJWT } from 'class-validator';

export class RefreshTokenDto implements RefreshRequest, LogoutRequest {
  @IsJWT()
  refreshToken!: string;
}
