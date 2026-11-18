import { type LiveSessionDto, LiveSessionStatus } from '@edtech/shared';

export type SessionPhase = 'upcoming' | 'live' | 'ended' | 'cancelled';

export interface ScheduleItem {
  session: LiveSessionDto;
  phase: SessionPhase;
  /** ms until the start (upcoming) or until the end (live); 0 otherwise. */
  remainingMs: number;
}

export interface Schedule {
  items: ScheduleItem[];
  /** The earliest upcoming session, if any. */
  next: ScheduleItem | undefined;
  liveCount: number;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A session is live while its time window contains `now`, whatever its stored status. */
export function phaseAt(session: LiveSessionDto, now: number): SessionPhase {
  if (session.status === LiveSessionStatus.Cancelled) return 'cancelled';
  const start = Date.parse(session.startsAt);
  const end = Date.parse(session.endsAt);
  if (now < start) return 'upcoming';
  if (now < end) return 'live';
  return 'ended';
}

export function buildSchedule(sessions: readonly LiveSessionDto[], now: number): Schedule {
  const items = sessions.map((session): ScheduleItem => {
    const phase = phaseAt(session, now);
    const remainingMs =
      phase === 'upcoming'
        ? Date.parse(session.startsAt) - now
        : phase === 'live'
          ? Date.parse(session.endsAt) - now
          : 0;
    return { session, phase, remainingMs };
  });
  const upcoming = items.filter((item) => item.phase === 'upcoming');
  return {
    items,
    next: upcoming.reduce<ScheduleItem | undefined>(
      (best, item) => (best && best.remainingMs <= item.remainingMs ? best : item),
      undefined,
    ),
    liveCount: items.filter((item) => item.phase === 'live').length,
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** `12:04` under an hour, `2:05:09` under a day. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / SECOND));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Short label for when an upcoming session starts, relative to `now`: a countdown within a day,
 * otherwise the weekday and time (`Fri 9:00 AM`), with the date when it is more than a week away.
 */
export function formatStartsIn(startsAt: string, now: number): string {
  const start = Date.parse(startsAt);
  const remaining = start - now;
  if (remaining < DAY) return `Starts in ${formatCountdown(remaining)}`;
  const options: Intl.DateTimeFormatOptions =
    remaining < 7 * DAY
      ? { weekday: 'short', hour: 'numeric', minute: '2-digit' }
      : { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' };
  return `Starts ${new Intl.DateTimeFormat(undefined, options).format(start)}`;
}

/** `Ends 6:30 PM (in 1:12:40)` */
export function formatEndsIn(endsAt: string, now: number): string {
  const end = Date.parse(endsAt);
  const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
  return `Ends ${time.format(end)} (in ${formatCountdown(end - now)})`;
}

/** `Ended 2 days ago`, `Ended 3 hours ago`. */
export function formatEndedAgo(endsAt: string, now: number): string {
  const elapsed = now - Date.parse(endsAt);
  const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  if (elapsed < HOUR) return `Ended ${relative.format(-Math.round(elapsed / MINUTE), 'minute')}`;
  if (elapsed < DAY) return `Ended ${relative.format(-Math.round(elapsed / HOUR), 'hour')}`;
  return `Ended ${relative.format(-Math.round(elapsed / DAY), 'day')}`;
}

/** `9 AM`, `14` - hour label in the browser locale. */
export function formatHour(at: number): string {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).format(at);
}
