import { type Role } from '@edtech/shared';
import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/** Roles allowed to call the route. Pass an entry of `ACCESS` from `@edtech/shared`. */
export const Roles = (roles: readonly Role[]) => SetMetadata(ROLES_KEY, roles);
