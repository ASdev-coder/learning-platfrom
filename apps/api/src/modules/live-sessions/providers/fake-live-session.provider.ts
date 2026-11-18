import { Injectable } from '@nestjs/common';

import { type JoinUrlRequest, type LiveSessionProvider } from './live-session.provider';

export const FAKE_LIVE_BASE_URL = 'https://live.fake.learn.test';

/** Dev/test adapter: builds a deterministic URL, no external calls. */
@Injectable()
export class FakeLiveSessionProvider implements LiveSessionProvider {
  getJoinUrl({ roomId, userId, displayName, role }: JoinUrlRequest): Promise<string> {
    const params = new URLSearchParams({ participant: userId, name: displayName, role });
    return Promise.resolve(`${FAKE_LIVE_BASE_URL}/rooms/${encodeURIComponent(roomId)}?${params}`);
  }
}
