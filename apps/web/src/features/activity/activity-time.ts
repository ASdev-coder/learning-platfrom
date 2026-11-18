import { type IsoDateString } from '@edtech/shared';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const relativeFormatter = new Intl.RelativeTimeFormat(undefined, {
  numeric: 'auto',
  style: 'short',
});
const dayFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** `now`, `12 sec. ago`, `3 min. ago`, `5 hr. ago`, `yesterday`, `14 days ago`. */
export function formatRelativeTime(value: IsoDateString, now: number): string {
  const diff = Math.max(0, now - new Date(value).getTime());
  if (diff < MINUTE) return relativeFormatter.format(-Math.floor(diff / SECOND), 'second');
  if (diff < HOUR) return relativeFormatter.format(-Math.floor(diff / MINUTE), 'minute');
  if (diff < DAY) return relativeFormatter.format(-Math.floor(diff / HOUR), 'hour');
  return relativeFormatter.format(-Math.floor(diff / DAY), 'day');
}

/** Calendar day in the browser time zone, e.g. `2026-11-11`. */
export function dayKey(value: IsoDateString): string {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** `Today`, `Yesterday` or `Monday, November 9, 2026` for a `dayKey`. */
export function formatDay(key: string, now: number): string {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const daysAgo = Math.round((today.getTime() - date.getTime()) / DAY);
  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  return dayFormatter.format(date);
}
