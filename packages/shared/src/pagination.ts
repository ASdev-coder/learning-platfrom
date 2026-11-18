/**
 * Query parameters accepted by every list endpoint.
 * `pageSize` is capped at `PAGINATION.maxPageSize` (100).
 * `sort` is a field name, prefixed with `-` for descending order (e.g. `-createdAt`).
 */
export interface PaginationQuery {
  page?: number;
  pageSize?: number;
  sort?: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
