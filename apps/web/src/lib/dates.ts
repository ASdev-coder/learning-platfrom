import { type IsoDateString } from '@edtech/shared';

/**
 * The only place where dates are formatted. The api sends UTC ISO strings; everything is
 * shown in the browser time zone (`Intl.DateTimeFormat` without an explicit `timeZone`).
 */

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const timeFormatter = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });

function toDate(value: IsoDateString | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

/** Browser time zone, e.g. `Europe/Kyiv`. */
export function getTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** `Nov 11, 2026` */
export function formatDate(value: IsoDateString | Date): string {
  return dateFormatter.format(toDate(value));
}

/** `Nov 11, 2026, 10:00 AM` */
export function formatDateTime(value: IsoDateString | Date): string {
  return dateTimeFormatter.format(toDate(value));
}

/** `Nov 11, 2026, 10:00 AM – 11:30 AM` (end date repeated only when it differs). */
export function formatDateTimeRange(
  start: IsoDateString | Date,
  end: IsoDateString | Date,
): string {
  const from = toDate(start);
  const to = toDate(end);
  const sameDay = dateFormatter.format(from) === dateFormatter.format(to);
  return `${dateTimeFormatter.format(from)} – ${
    sameDay ? timeFormatter.format(to) : dateTimeFormatter.format(to)
  }`;
}
