import { NotFoundException } from '@nestjs/common';

/** 404 used both for missing resources and for ownership / enrollment failures (do not leak existence). */
export function notFound(resource: string): NotFoundException {
  return new NotFoundException(`${resource} not found`);
}
