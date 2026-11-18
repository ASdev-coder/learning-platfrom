import { ProgressState, type StudentLessonDto } from '@edtech/shared';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const STATE: Record<ProgressState, [label: string, className: string]> = {
  [ProgressState.NotStarted]: ['Not started', 'bg-muted-foreground/20'],
  [ProgressState.InProgress]: ['In progress', 'bg-primary/45'],
  [ProgressState.Completed]: ['Completed', 'bg-primary'],
};

/** One dot per lesson of the course, in course order, twelve per row. */
export function LessonStrip({ lessons }: { lessons: StudentLessonDto[] }) {
  return (
    <div className="grid w-max grid-cols-12 gap-1">
      {lessons.map((lesson, index) => {
        const [label, className] = STATE[lesson.state];
        return (
          <Tooltip key={lesson.lessonId}>
            <TooltipTrigger asChild>
              <span
                tabIndex={0}
                aria-label={`${lesson.title}: ${label}`}
                className={cn('size-2.5 rounded-full outline-none focus-visible:ring-2', className)}
              />
            </TooltipTrigger>
            <TooltipContent>
              {index + 1}. {lesson.title} · {label}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
