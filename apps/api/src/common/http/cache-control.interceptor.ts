import {
  applyDecorators,
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  SetMetadata,
  UseInterceptors,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Response } from 'express';
import { type Observable, tap } from 'rxjs';

export const CACHE_FOR_KEY = 'cacheForSeconds';

@Injectable()
export class CacheControlInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const seconds = this.reflector.get<number | undefined>(CACHE_FOR_KEY, context.getHandler());
    if (seconds === undefined) {
      return next.handle();
    }
    const response = context.switchToHttp().getResponse<Response>();
    return next.handle().pipe(
      tap(() => {
        response.setHeader('Cache-Control', `private, max-age=${seconds}`);
      }),
    );
  }
}

/**
 * Course data changes rarely, so let the browser reuse the response of a GET route
 * for `seconds` instead of asking the api again. Opt-in per route.
 */
export const CacheFor = (seconds: number) =>
  applyDecorators(SetMetadata(CACHE_FOR_KEY, seconds), UseInterceptors(CacheControlInterceptor));
