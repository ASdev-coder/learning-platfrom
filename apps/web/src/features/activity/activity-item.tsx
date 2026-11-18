import { type CourseActivityDto, CourseActivityType } from '@edtech/shared';
import { CheckCircle2, UserPlus, Video } from 'lucide-react';

import { RelativeTime } from '@/features/activity/relative-time';

const ICON = {
  [CourseActivityType.Enrolled]: UserPlus,
  [CourseActivityType.LessonCompleted]: CheckCircle2,
  [CourseActivityType.SessionJoined]: Video,
} as const;

function Description({ event }: { event: CourseActivityDto }) {
  const name = <span className="font-medium">{event.student.fullName}</span>;
  switch (event.type) {
    case CourseActivityType.Enrolled:
      return <>{name} enrolled in the course</>;
    case CourseActivityType.LessonCompleted:
      return (
        <>
          {name} completed <span className="font-medium">{event.lesson?.title}</span>
        </>
      );
    case CourseActivityType.SessionJoined:
      return (
        <>
          {name} joined <span className="font-medium">{event.session?.title}</span>
        </>
      );
  }
}

export function ActivityItem({ event, day }: { event: CourseActivityDto; day: string }) {
  const Icon = ICON[event.type];
  return (
    <li data-day={day} className="flex items-center gap-4 px-5 py-3">
      <span className="bg-accent text-accent-foreground flex size-8 shrink-0 items-center justify-center rounded-full">
        <Icon className="size-4" aria-hidden />
      </span>
      <p className="min-w-0 flex-1 text-sm">
        <Description event={event} />
      </p>
      <RelativeTime
        value={event.occurredAt}
        className="text-muted-foreground shrink-0 text-xs tabular-nums"
      />
    </li>
  );
}
