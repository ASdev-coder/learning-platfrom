import { AnnouncementState } from '@edtech/shared';

import { type AnnouncementEntity } from './entities/announcement.entity';

/** Where the announcement is in its life at the moment `at`. */
export function announcementStateAt(
  announcement: Pick<AnnouncementEntity, 'publishAt' | 'expiresAt'>,
  at: Date,
): AnnouncementState {
  if (announcement.publishAt > at) return AnnouncementState.Scheduled;
  if (announcement.expiresAt !== null && announcement.expiresAt <= at) {
    return AnnouncementState.Expired;
  }
  return AnnouncementState.Active;
}
