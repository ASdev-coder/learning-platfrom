import { type CourseActivityDto } from '@edtech/shared';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';

import { PATHS } from '@/app/paths';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Card } from '@/components/ui/card';
import { ActivityItem } from '@/features/activity/activity-item';
import { dayKey, formatDay } from '@/features/activity/activity-time';
import { useCourseActivity } from '@/features/activity/api';

/** Older events are requested when the end of the list is this close to the viewport. */
const LOAD_MORE_DISTANCE_PX = 1200;

interface DayGroup {
  day: string;
  events: CourseActivityDto[];
}

function groupByDay(events: CourseActivityDto[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const event of events) {
    const day = dayKey(event.occurredAt);
    const last = groups.at(-1);
    if (last?.day === day) last.events.push(event);
    else groups.push({ day, events: [event] });
  }
  return groups;
}

export default function CourseActivityPage() {
  const { id = '' } = useParams();
  const feed = useCourseActivity(id);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = feed;
  const barRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // Day of the topmost visible event, shown in the bar that sticks to the top while scrolling.
  const [currentDay, setCurrentDay] = useState<string>();

  useEffect(() => {
    const onScroll = () => {
      const list = listRef.current;
      if (list) {
        const barBottom = barRef.current?.getBoundingClientRect().bottom ?? 0;
        let day: string | undefined;
        for (const row of list.querySelectorAll<HTMLElement>('[data-day]')) {
          if (row.getBoundingClientRect().top < barBottom) day = row.dataset.day;
        }
        setCurrentDay(day);
      }

      const { scrollHeight } = document.documentElement;
      const distance = scrollHeight - window.scrollY - window.innerHeight;
      if (distance < LOAD_MORE_DISTANCE_PX && hasNextPage && !isFetchingNextPage) {
        void fetchNextPage();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const events = feed.data?.pages.flatMap((page) => page.items) ?? [];
  const groups = groupByDay(events);
  // `Today` / `Yesterday` are relative to the moment the feed was loaded.
  const now = feed.dataUpdatedAt;

  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            to={PATHS.course(id)}
            className="hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Course
          </Link>
        }
        title="Activity"
        description="Enrollments, completed lessons and live session visits, newest first."
      />

      {feed.isPending ? (
        <LoadingState rows={2} label="Loading activity…" />
      ) : feed.isError ? (
        <ErrorState error={feed.error} onRetry={() => void feed.refetch()} />
      ) : events.length === 0 ? (
        <EmptyState
          title="No activity yet"
          description="Enrollments and progress of students will show up here."
        />
      ) : (
        <>
          <div ref={barRef} className="sticky top-0 z-10 flex h-0 justify-center">
            {currentDay && (
              <span className="bg-background/90 mt-2 h-fit rounded-full border px-3 py-1 text-xs font-medium shadow-sm backdrop-blur">
                {formatDay(currentDay, now)}
              </span>
            )}
          </div>
          <Card ref={listRef} className="gap-0 overflow-hidden py-0">
            {groups.map((group) => (
              <section key={group.day} aria-label={formatDay(group.day, now)}>
                <h2 className="bg-muted/60 text-muted-foreground border-b px-5 py-2 text-xs font-semibold tracking-wide uppercase">
                  {formatDay(group.day, now)}
                </h2>
                <ul className="divide-y border-b">
                  {group.events.map((event) => (
                    <ActivityItem key={event.id} event={event} day={group.day} />
                  ))}
                </ul>
              </section>
            ))}
          </Card>
          <div className="text-muted-foreground flex justify-center py-6 text-sm">
            {isFetchingNextPage ? (
              <Loader2 className="animate-spin" aria-label="Loading older activity" />
            ) : hasNextPage ? null : (
              'This is where the course started.'
            )}
          </div>
        </>
      )}
    </>
  );
}
