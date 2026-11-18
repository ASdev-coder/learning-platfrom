import { CalendarClock, Radio } from 'lucide-react';

import { formatStartsIn, type ScheduleItem } from './schedule';

interface NextSessionBannerProps {
  next: ScheduleItem | undefined;
  liveCount: number;
  now: number;
}

export function NextSessionBanner({ next, liveCount, now }: NextSessionBannerProps) {
  if (liveCount === 0 && !next) return null;
  return (
    <div
      role="status"
      className="bg-card flex flex-col gap-1 rounded-2xl border px-4 py-3 text-sm shadow-sm"
    >
      {liveCount > 0 && (
        <span className="text-live inline-flex items-center gap-2 font-medium">
          <Radio className="size-4" aria-hidden />
          {liveCount === 1 ? '1 session is live now' : `${liveCount} sessions are live now`}
        </span>
      )}
      {next && (
        <span className="inline-flex items-center gap-2">
          <CalendarClock className="text-muted-foreground size-4" aria-hidden />
          <span>
            Next: <span className="font-medium">{next.session.title}</span>
            <span className="text-muted-foreground tabular-nums">
              {' · '}
              {formatStartsIn(next.session.startsAt, now)}
            </span>
          </span>
        </span>
      )}
    </div>
  );
}
