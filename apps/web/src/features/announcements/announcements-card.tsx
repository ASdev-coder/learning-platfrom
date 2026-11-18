import { AnnouncementState, type AnnouncementDto } from '@edtech/shared';
import { Megaphone } from 'lucide-react';

import { ErrorState } from '@/components/error-state';
import { AnnouncementStateBadge } from '@/components/status-badges';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAnnouncements } from '@/features/announcements/api';
import { AnnouncementForm } from '@/features/announcements/announcement-form';
import { formatDateTime } from '@/lib/dates';

interface AnnouncementsCardProps {
  courseId: string;
  /** Owner instructor or admin: sees every announcement and can post. */
  canPost: boolean;
}

function AnnouncementItem({
  announcement,
  showState,
}: {
  announcement: AnnouncementDto;
  showState: boolean;
}) {
  const { state } = announcement;
  return (
    <li className="space-y-1.5 px-6 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">{announcement.title}</h3>
        {showState && state !== AnnouncementState.Active && (
          <AnnouncementStateBadge state={state} />
        )}
      </div>
      <p className="text-muted-foreground text-xs">
        {state === AnnouncementState.Scheduled ? 'Publishes' : 'Published'}{' '}
        {formatDateTime(announcement.publishAt)}
        {announcement.expiresAt && (
          <>
            {' · '}
            {state === AnnouncementState.Expired ? 'Expired' : 'Expires'}{' '}
            {formatDateTime(announcement.expiresAt)}
          </>
        )}
      </p>
      <p className="text-sm leading-relaxed whitespace-pre-line">{announcement.body}</p>
    </li>
  );
}

export function AnnouncementsCard({ courseId, canPost }: AnnouncementsCardProps) {
  const announcements = useAnnouncements(courseId, true);

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4">
        <CardTitle className="inline-flex items-center gap-2">
          <Megaphone className="text-primary size-4" aria-hidden />
          Announcements
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        {announcements.isPending && (
          <p className="text-muted-foreground px-6 py-4 text-sm">Loading announcements…</p>
        )}
        {announcements.isError && (
          <div className="p-4">
            <ErrorState
              title="Could not load announcements"
              error={announcements.error}
              onRetry={() => void announcements.refetch()}
            />
          </div>
        )}
        {announcements.data &&
          (announcements.data.items.length === 0 ? (
            <p className="text-muted-foreground px-6 py-4 text-sm">No announcements yet.</p>
          ) : (
            <ul className="divide-y">
              {announcements.data.items.map((announcement) => (
                <AnnouncementItem
                  key={announcement.id}
                  announcement={announcement}
                  showState={canPost}
                />
              ))}
            </ul>
          ))}
        {canPost && (
          <div className="border-t p-6">
            <h3 className="mb-4 text-sm font-semibold">New announcement</h3>
            <AnnouncementForm courseId={courseId} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
