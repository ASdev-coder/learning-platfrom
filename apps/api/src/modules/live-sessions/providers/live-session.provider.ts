import { type Role } from '@edtech/shared';

export interface JoinUrlRequest {
  roomId: string;
  userId: string;
  displayName: string;
  role: Role;
}

/**
 * Port to an external live-session provider (Zoom, Jitsi, ...).
 * The base version ships only `FakeLiveSessionProvider`; real adapters are deferred.
 */
export interface LiveSessionProvider {
  getJoinUrl(request: JoinUrlRequest): Promise<string>;
}

export const LIVE_SESSION_PROVIDER = Symbol('LIVE_SESSION_PROVIDER');
