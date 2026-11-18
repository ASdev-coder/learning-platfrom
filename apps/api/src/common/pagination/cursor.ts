import { BadRequestException } from '@nestjs/common';

/** Position of a row in a feed ordered by `(created_at, id)`. */
export interface CursorPosition {
  createdAt: Date;
  id: string;
}

/** `before` - older rows, `after` - newer rows, `upTo` - the cursor row and everything older. */
export type CursorComparison = 'before' | 'after' | 'upTo';

const OPERATORS: Record<CursorComparison, string> = { before: '<', after: '>', upTo: '<=' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `{ createdAt, id }` -> opaque base64url string handed to the web. */
export function encodeCursor({ createdAt, id }: CursorPosition): string {
  return Buffer.from(`${createdAt.toISOString()}|${id}`).toString('base64url');
}

/** Inverse of `encodeCursor`; a malformed cursor is answered with 400. */
export function decodeCursor(cursor: string): CursorPosition {
  const [time = '', id = ''] = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
  const createdAt = new Date(time);
  if (Number.isNaN(createdAt.getTime()) || !UUID.test(id)) {
    throw new BadRequestException('Malformed cursor');
  }
  return { createdAt, id };
}

/**
 * Row-value comparison with a cursor, e.g. `(n.created_at, n.id) < (:cursorTime, :cursorId)`.
 * Pass the query alias for SELECT builders; UPDATE builders reference bare columns.
 */
export function cursorWhere(
  comparison: CursorComparison,
  cursor: CursorPosition,
  alias?: string,
): [string, Record<string, unknown>] {
  const column = (name: string) => (alias ? `${alias}.${name}` : name);
  return [
    `(${column('created_at')}, ${column('id')}) ${OPERATORS[comparison]} (:cursorTime, :cursorId)`,
    { cursorTime: cursor.createdAt, cursorId: cursor.id },
  ];
}
