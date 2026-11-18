import { type IsoDateString } from '@edtech/shared';
import { useEffect, useState } from 'react';

import { formatRelativeTime } from '@/features/activity/activity-time';
import { formatDateTime } from '@/lib/dates';

/** `3 min. ago`, kept up to date while the page is open; the exact time is in the tooltip. */
export function RelativeTime({ value, className }: { value: IsoDateString; className?: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <time dateTime={value} title={formatDateTime(value)} className={className}>
      {formatRelativeTime(value, now)}
    </time>
  );
}
