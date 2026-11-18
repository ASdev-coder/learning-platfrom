import { type Paginated } from '@edtech/shared';

export interface PageRequest {
  page: number;
  pageSize: number;
}

export function pageOffset({ page, pageSize }: PageRequest): number {
  return (page - 1) * pageSize;
}

export function toPaginated<T>(
  items: T[],
  total: number,
  { page, pageSize }: PageRequest,
): Paginated<T> {
  return { items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
}

/** `-createdAt` -> `{ field: 'createdAt', direction: 'DESC' }`. */
export function parseSort<F extends string>(
  sort: string | undefined,
  fallback: string,
): { field: F; direction: 'ASC' | 'DESC' } {
  const value = sort ?? fallback;
  return value.startsWith('-')
    ? { field: value.slice(1) as F, direction: 'DESC' }
    : { field: value as F, direction: 'ASC' };
}
