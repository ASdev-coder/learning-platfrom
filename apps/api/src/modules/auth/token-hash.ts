import { createHash } from 'node:crypto';

/** Refresh tokens are high-entropy JWTs, so a fast SHA-256 digest is enough to store them safely. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
