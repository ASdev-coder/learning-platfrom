import { type InstructorSummaryDto, type MeDto } from '@edtech/shared';

import { type UserEntity } from './entities/user.entity';

export function toMeDto(user: UserEntity): MeDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toInstructorSummaryDto(
  user: Pick<UserEntity, 'id' | 'fullName'>,
): InstructorSummaryDto {
  return { id: user.id, fullName: user.fullName };
}
