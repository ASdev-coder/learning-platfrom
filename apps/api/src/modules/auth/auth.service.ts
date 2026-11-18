import { randomUUID } from 'node:crypto';

import {
  ACCESS_TOKEN_TTL_SECONDS,
  type AuthTokens,
  type LoginResponse,
  type MeDto,
  REFRESH_TOKEN_TTL_SECONDS,
} from '@edtech/shared';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, type EntityManager, IsNull } from 'typeorm';

import { type EnvironmentVariables } from '../../config/env.validation';
import {
  type AccessTokenPayload,
  type AuthUser,
  type RefreshTokenPayload,
} from '../../common/types/auth-user';
import { notFound } from '../../common/http/not-found';
import { type UserEntity } from '../users/entities/user.entity';
import { toMeDto } from '../users/users.mapper';
import { UsersService } from '../users/users.service';
import { RefreshTokenEntity } from './entities/refresh-token.entity';
import { hashToken } from './token-hash';

/** Compared against when the email is unknown, so the response time does not reveal it. */
const DUMMY_HASH = '$2b$10$wpfr3vS7meChi8eR2XfkyuxHh.AjW0XR2OkkXgQixi0w5.KOyIMO6';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async login(email: string, password: string): Promise<LoginResponse> {
    const user = await this.users.findByEmail(email);
    const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) throw new UnauthorizedException('Invalid email or password');

    const tokens = await this.issueTokens(user, this.dataSource.manager);
    return { ...tokens, user: toMeDto(user) };
  }

  /** Rotation: the presented token is revoked atomically and a new pair is issued. */
  async refresh(refreshToken: string): Promise<AuthTokens> {
    const payload = await this.verifyRefreshToken(refreshToken);
    if (!payload) throw new UnauthorizedException('Invalid or expired refresh token');

    return this.dataSource.transaction(async (manager) => {
      const result = await manager
        .createQueryBuilder()
        .update(RefreshTokenEntity)
        .set({ revokedAt: () => 'now()' })
        .where('id = :id', { id: payload.jti })
        .andWhere('user_id = :userId', { userId: payload.sub })
        .andWhere('token_hash = :hash', { hash: hashToken(refreshToken) })
        .andWhere('revoked_at IS NULL')
        .andWhere('expires_at > now()')
        .execute();
      if (result.affected !== 1) {
        throw new UnauthorizedException('Invalid or expired refresh token');
      }

      const user = await this.users.findById(payload.sub);
      if (!user) throw new UnauthorizedException('Invalid or expired refresh token');
      return this.issueTokens(user, manager);
    });
  }

  /** Revokes the given refresh token of the current user. Idempotent. */
  async logout(user: AuthUser, refreshToken: string): Promise<void> {
    const payload = await this.verifyRefreshToken(refreshToken, { ignoreExpiration: true });
    if (!payload || payload.sub !== user.id) return;
    const tokens = this.dataSource.getRepository(RefreshTokenEntity);
    const where = {
      id: payload.jti,
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      revokedAt: IsNull(),
    };
    await tokens.update(where, { revokedAt: new Date() });
  }

  async me(user: AuthUser): Promise<MeDto> {
    const entity = await this.users.findById(user.id);
    if (!entity) throw notFound('User');
    return toMeDto(entity);
  }

  private async issueTokens(user: UserEntity, manager: EntityManager): Promise<AuthTokens> {
    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      typ: 'access',
    };
    const accessToken = await this.jwt.signAsync(accessPayload, {
      secret: this.config.get('JWT_SECRET', { infer: true }),
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    });

    const id = randomUUID();
    const refreshPayload: RefreshTokenPayload = { sub: user.id, jti: id, typ: 'refresh' };
    const refreshToken = await this.jwt.signAsync(refreshPayload, {
      secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
      expiresIn: REFRESH_TOKEN_TTL_SECONDS,
    });

    await manager.getRepository(RefreshTokenEntity).insert({
      id,
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
      revokedAt: null,
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    };
  }

  private async verifyRefreshToken(
    token: string,
    options: { ignoreExpiration?: boolean } = {},
  ): Promise<RefreshTokenPayload | null> {
    try {
      const payload = await this.jwt.verifyAsync<RefreshTokenPayload>(token, {
        secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
        ignoreExpiration: options.ignoreExpiration ?? false,
      });
      return payload.typ === 'refresh' && payload.jti ? payload : null;
    } catch {
      return null;
    }
  }
}
