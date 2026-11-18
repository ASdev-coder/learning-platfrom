import { EnrollmentStatus, LessonType, Role, type LessonSummaryDto } from '@edtech/shared';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  ChevronDown,
  Clock,
  Eye,
  FileText,
  HelpCircle,
  Layers,
  Loader2,
  PlayCircle,
  UserRound,
} from 'lucide-react';
import { type ReactNode } from 'react';
import { Link, useParams } from 'react-router';

import { PATHS } from '@/app/paths';
import { CourseCover } from '@/components/course-cover';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingState } from '@/components/loading-state';
import { ProgressRing } from '@/components/progress-ring';
import { CourseStatusBadge, EnrollmentStatusBadge } from '@/components/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AnnouncementsCard } from '@/features/announcements/announcements-card';
import { useCourse } from '@/features/catalog/api';
import { getCourseCapabilities } from '@/features/catalog/course-capabilities';
import { useEnroll, useMyEnrollmentForCourse } from '@/features/enrollments/api';
import { nextLesson } from '@/features/enrollments/next-lesson';
import { cn } from '@/lib/utils';
import { useCurrentUser } from '@/stores/auth-store';

const LESSON_ICON = {
  [LessonType.Video]: PlayCircle,
  [LessonType.Text]: FileText,
  [LessonType.Quiz]: HelpCircle,
} as const;

function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

function totalMinutes(lessons: readonly LessonSummaryDto[]): number {
  return lessons.reduce((sum, lesson) => sum + lesson.durationMin, 0);
}

function Chip({ icon: Icon, children }: { icon: typeof Clock; children: ReactNode }) {
  return (
    <span className="bg-background/70 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur">
      <Icon className="text-primary size-3.5" aria-hidden />
      {children}
    </span>
  );
}

export default function CourseDetailsPage() {
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const course = useCourse(id);
  const myEnrollment = useMyEnrollmentForCourse(id);
  const enroll = useEnroll(id);

  if (course.isPending) return <LoadingState label="Loading course…" />;
  if (course.isError) {
    return <ErrorState error={course.error} onRetry={() => void course.refetch()} />;
  }

  const isStudent = user?.role === Role.Student;
  const enrollmentPending = isStudent && myEnrollment.isPending;
  const { enrollment } = myEnrollment;
  const can = getCourseCapabilities(user, course.data, enrollment);
  const lessons = course.data.modules.flatMap((m) => m.lessons);
  const upNext = enrollment ? nextLesson(course.data, enrollment) : undefined;
  const showUpNext = enrollment?.status === EnrollmentStatus.Active;

  return (
    <>
      <section className="bg-card relative mb-8 overflow-hidden rounded-2xl border shadow-sm">
        <CourseCover
          id={course.data.id}
          title={course.data.title}
          plain
          className="absolute inset-0 opacity-40"
        />
        <div className="relative flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-start">
            <CourseCover
              id={course.data.id}
              title={course.data.title}
              className="size-20 shrink-0 rounded-2xl shadow-sm"
            />
            <div className="min-w-0 space-y-3">
              <CourseStatusBadge status={course.data.status} />
              <h1 className="text-3xl font-semibold tracking-tight">{course.data.title}</h1>
              <p className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
                <UserRound className="size-4" aria-hidden />
                by {course.data.instructor.fullName}
              </p>
              <div className="flex flex-wrap gap-2">
                <Chip icon={Layers}>{course.data.moduleCount} modules</Chip>
                <Chip icon={BookOpen}>{course.data.lessonCount} lessons</Chip>
                <Chip icon={Clock}>{formatMinutes(totalMinutes(lessons))}</Chip>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:shrink-0 lg:justify-end">
            <Button variant="outline" asChild>
              <Link to={PATHS.coursePreview(id)}>
                <Eye /> Preview
              </Link>
            </Button>
            {can.canViewLiveSessions && (
              <Button variant="outline" asChild>
                <Link to={PATHS.liveSessions(id)}>
                  <CalendarClock /> Live sessions
                </Link>
              </Button>
            )}
            {can.canViewReport && (
              <Button variant="outline" asChild>
                <Link to={PATHS.report(id)}>
                  <BarChart3 /> Report
                </Link>
              </Button>
            )}
            {can.canViewActivity && (
              <Button variant="outline" asChild>
                <Link to={PATHS.activity(id)}>
                  <Activity /> Activity
                </Link>
              </Button>
            )}
            {isStudent && !enrollmentPending && can.canEnroll && (
              <Button size="lg" onClick={() => enroll.mutate()} disabled={enroll.isPending}>
                {enroll.isPending && <Loader2 className="animate-spin" aria-hidden />}
                Enroll
              </Button>
            )}
          </div>
        </div>
      </section>

      <div
        className={cn(
          'grid gap-8',
          enrollment && 'lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start',
        )}
      >
        <div className="min-w-0 space-y-8">
          <p className="text-muted-foreground max-w-3xl leading-relaxed whitespace-pre-line">
            {course.data.description}
          </p>

          {isStudent && myEnrollment.isError && (
            <ErrorState
              title="Could not load your enrollment"
              error={myEnrollment.error}
              onRetry={() => void myEnrollment.refetch()}
            />
          )}

          {isStudent && !enrollmentPending && !enrollment && !can.canEnroll && (
            <p className="bg-muted text-muted-foreground rounded-xl px-4 py-3 text-sm">
              This course is not open for enrollment.
            </p>
          )}

          {can.canViewAnnouncements && (
            <AnnouncementsCard courseId={id} canPost={can.canPostAnnouncements} />
          )}

          <div>
            <h2 className="mb-4 text-xl font-semibold tracking-tight">Course content</h2>
            {course.data.modules.length === 0 ? (
              <EmptyState title="No modules yet" />
            ) : (
              <div className="space-y-3">
                {course.data.modules.map((module) => (
                  <details
                    key={module.id}
                    open
                    className="group bg-card overflow-hidden rounded-2xl border shadow-sm"
                  >
                    <summary className="hover:bg-muted/50 flex cursor-pointer list-none items-center gap-4 px-5 py-4 transition-colors [&::-webkit-details-marker]:hidden">
                      <span className="bg-accent text-accent-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums">
                        {module.position}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{module.title}</span>
                        <span className="text-muted-foreground block text-xs">
                          {module.lessons.length} lessons ·{' '}
                          {formatMinutes(totalMinutes(module.lessons))}
                        </span>
                      </span>
                      <ChevronDown
                        className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180"
                        aria-hidden
                      />
                    </summary>
                    <ul className="divide-y border-t">
                      {module.lessons.map((lesson) => {
                        const Icon = LESSON_ICON[lesson.type];
                        return (
                          <li key={lesson.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                            <span className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
                              <Icon className="size-4" aria-hidden />
                            </span>
                            {can.canOpenLessons ? (
                              <Link
                                to={PATHS.lesson(lesson.id)}
                                className="hover:text-primary flex-1 font-medium transition-colors"
                              >
                                {lesson.title}
                              </Link>
                            ) : (
                              <span className="flex-1">{lesson.title}</span>
                            )}
                            {showUpNext && lesson.id === upNext?.id && (
                              <Badge variant="soft">Up next</Badge>
                            )}
                            <span className="text-muted-foreground text-xs tabular-nums">
                              {lesson.durationMin} min
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                ))}
              </div>
            )}
          </div>
        </div>

        {enrollment && (
          <aside className="lg:sticky lg:top-8">
            <Card className="gap-5">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>Your progress</CardTitle>
                  <EnrollmentStatusBadge status={enrollment.status} />
                </div>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-4 text-center">
                <ProgressRing value={enrollment.progress.percent} label="Course progress" />
                <p className="text-muted-foreground text-sm">
                  <span className="text-foreground font-semibold tabular-nums">
                    {enrollment.progress.completedLessons} of {enrollment.progress.totalLessons}
                  </span>{' '}
                  lessons completed
                </p>
                {can.canOpenLessons && upNext && (
                  <Button asChild className="w-full">
                    <Link to={PATHS.lesson(upNext.id)}>
                      {enrollment.progress.completedLessons === 0 ? 'Start learning' : 'Continue'}
                      <ArrowRight aria-hidden />
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          </aside>
        )}
      </div>
    </>
  );
}
