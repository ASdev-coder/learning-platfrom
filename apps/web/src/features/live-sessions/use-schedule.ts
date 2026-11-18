import { type LiveSessionDto } from '@edtech/shared';
import { useMemo } from 'react';

import { useNow } from './clock-store';
import { buildSchedule, type Schedule } from './schedule';

/** Sessions with their phase and countdown, kept in sync with the clock. */
export function useSchedule(sessions: readonly LiveSessionDto[]): Schedule & { now: number } {
  const now = useNow();
  const schedule = useMemo(() => buildSchedule(sessions, now), [sessions, now]);
  return { ...schedule, now };
}
