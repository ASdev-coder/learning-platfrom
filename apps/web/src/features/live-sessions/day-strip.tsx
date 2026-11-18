import { cn } from '@/lib/utils';

import { formatHour } from './schedule';

const HOUR = 60 * 60 * 1000;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

interface DayStripProps {
  startsAt: string;
  endsAt: string;
  now: number;
}

/** The session's day hour by hour: its slot is filled, the current hour is outlined. */
export function DayStrip({ startsAt, endsAt, now }: DayStripProps) {
  const start = Date.parse(startsAt);
  const end = Date.parse(endsAt);
  const day = new Date(start);
  day.setHours(0, 0, 0, 0);

  return (
    <div className="mt-2 flex gap-px max-md:hidden" aria-hidden>
      {HOURS.map((hour) => {
        const from = day.getTime() + hour * HOUR;
        const to = from + HOUR;
        const busy = from < end && to > start;
        const current = now >= from && now < to;
        return (
          <span
            key={hour}
            title={formatHour(from)}
            className={cn(
              'h-1.5 w-1.5 rounded-[1px]',
              busy ? 'bg-primary' : 'bg-muted',
              current && 'ring-live ring-1 ring-offset-1',
            )}
          />
        );
      })}
    </div>
  );
}
