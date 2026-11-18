import { type LoginRequest } from '@edtech/shared';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { ToLowerCase } from '../../../common/validation/transformers';

export class LoginDto implements LoginRequest {
  @ToLowerCase()
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  password!: string;
}
