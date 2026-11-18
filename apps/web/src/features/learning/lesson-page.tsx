import {
  ACCESS,
  canAccess,
  EnrollmentStatus,
  LessonType,
  ProgressState,
  type CourseDetailsDto,
} from '@edtech/shared';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  HelpCircle,
  Loader2,
  PlayCircle,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router';

import { PATHS } from '@/app/paths';
import { ErrorState } from '@/components/error-state';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { ProgressStateBadge } from '@/components/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useCourse } from '@/features/catalog/api';
import { useMyEnrollmentForCourse } from '@/features/enrollments/api';
import { nextLesson } from '@/features/enrollments/next-lesson';
import { useLesson, useUpdateLessonProgress } from '@/features/learning/api';
import { isUrl, linkify } from '@/features/learning/linkify';
import { useCurrentUser } from '@/stores/auth-store';

const LESSON_ICON = {
  [LessonType.Video]: PlayCircle,
  [LessonType.Text]: FileText,
  [LessonType.Quiz]: HelpCircle,
} as const;

function neighbours(course: CourseDetailsDto | undefined, lessonId: string) {
  const lessons = course?.modules.flatMap((m) => m.lessons) ?? [];
  const index = lessons.findIndex((l) => l.id === lessonId);
  return {
    previous: index > 0 ? lessons[index - 1] : undefined,
    next: index >= 0 ? lessons[index + 1] : undefined,
  };
}

function LessonContent({ content }: { content: string }) {
  const urlOnly = useMemo(() => isUrl(content), [content]);
  if (urlOnly) {
    return (
      <a
        href={content.trim()}
        target="_blank"
        rel="noreferrer"
        className="text-primary inline-flex items-center gap-2 font-medium underline-offset-4 hover:underline"
      >
        Open lesson material <ExternalLink className="size-4" aria-hidden />
      </a>
    );
  }
  return <div className="text-foreground/90 leading-8 whitespace-pre-line">{linkify(content)}</div>;
}

export default function LessonPage() {
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const lesson = useLesson(id);
  const course = useCourse(lesson.data?.courseId);
  const { enrollment } = useMyEnrollmentForCourse(lesson.data?.courseId);
  const updateProgress = useUpdateLessonProgress(id);
  const canTrack = canAccess(user?.role, ACCESS.lessons.updateProgress);

  if (lesson.isPending) return <LoadingState label="Loading lesson…" />;
  if (lesson.isError) {
    return <ErrorState error={lesson.error} onRetry={() => void lesson.refetch()} />;
  }

  const { previous, next } = neighbours(course.data, id);
  const completed = lesson.data.progressState === ProgressState.Completed;
  const upNext =
    course.data && enrollment?.status === EnrollmentStatus.Active
      ? nextLesson(course.data, enrollment)
      : undefined;
  const TypeIcon = LESSON_ICON[lesson.data.type];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow={
          <Link
            to={PATHS.course(lesson.data.courseId)}
            className="hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {course.data?.title ?? 'Back to course'}
          </Link>
        }
        title={lesson.data.title}
        description={
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant="soft" className="capitalize">
              <TypeIcon aria-hidden />
              {lesson.data.type}
            </Badge>
            <Badge variant="muted">
              <Clock aria-hidden /> {lesson.data.durationMin} min
            </Badge>
            {canTrack && lesson.data.progressState && (
              <ProgressStateBadge state={lesson.data.progressState} />
            )}
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {lesson.data.videoUrl && (
              <Button size="lg" variant="outline" asChild>
                <a href={lesson.data.videoUrl} target="_blank" rel="noreferrer">
                  <PlayCircle aria-hidden />
                  Watch video
                </a>
              </Button>
            )}
            {canTrack && (
              <Button
                size="lg"
                variant={completed ? 'secondary' : 'default'}
                onClick={() => updateProgress.mutate(ProgressState.Completed)}
                disabled={completed || updateProgress.isPending}
              >
                {updateProgress.isPending ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <CheckCircle2 aria-hidden />
                )}
                {completed ? 'Completed' : 'Mark as completed'}
              </Button>
            )}
          </div>
        }
      />

      {canTrack && enrollment && (
        <div className="bg-card mb-6 flex items-center gap-4 rounded-2xl border px-5 py-3 shadow-sm">
          <span className="text-sm font-medium whitespace-nowrap">Course progress</span>
          <Progress
            value={enrollment.progress.percent}
            aria-label="Course progress"
            className="flex-1"
          />
          <p
            className="text-muted-foreground text-sm whitespace-nowrap tabular-nums"
            data-testid="course-progress-text"
          >
            {enrollment.progress.completedLessons} of {enrollment.progress.totalLessons} lessons ·{' '}
            {enrollment.progress.percent}%
          </p>
          {completed && upNext && upNext.id !== id && (
            <Link
              to={PATHS.lesson(upNext.id)}
              className="text-primary inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap underline-offset-4 hover:underline"
            >
              Up next: {upNext.title}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      )}

      <Card className="py-8">
        <CardContent className="px-6 text-[1.0625rem] sm:px-10">
          <LessonContent content={lesson.data.content} />
        </CardContent>
      </Card>

      {(previous || next) && (
        <nav aria-label="Lessons" className="mt-8 grid gap-4 sm:grid-cols-2">
          {previous ? (
            <Link
              to={PATHS.lesson(previous.id)}
              className="group bg-card hover:border-primary/40 flex items-center gap-4 rounded-2xl border p-5 shadow-sm transition-all hover:shadow-md"
            >
              <ArrowLeft
                className="text-muted-foreground group-hover:text-primary size-5 shrink-0 transition-colors"
                aria-hidden
              />
              <span className="min-w-0">
                <span className="text-muted-foreground block text-xs">Previous lesson</span>
                <span className="block truncate font-medium">{previous.title}</span>
              </span>
            </Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          {next && (
            <Link
              to={PATHS.lesson(next.id)}
              className="group bg-card hover:border-primary/40 flex items-center justify-end gap-4 rounded-2xl border p-5 text-right shadow-sm transition-all hover:shadow-md"
            >
              <span className="min-w-0">
                <span className="text-muted-foreground block text-xs">Next lesson</span>
                <span className="block truncate font-medium">{next.title}</span>
              </span>
              <ArrowRight
                className="text-muted-foreground group-hover:text-primary size-5 shrink-0 transition-colors"
                aria-hidden
              />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
