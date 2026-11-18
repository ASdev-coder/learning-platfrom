import { type Role } from '@edtech/shared';

/** Authenticated principal attached to the request by `JwtAuthGuard`. */
export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

/** Claims of the access token. */
export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
  typ: 'access';
}

/** Claims of the refresh token. `jti` is the id of the RefreshToken row. */
export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  typ: 'refresh';
}
