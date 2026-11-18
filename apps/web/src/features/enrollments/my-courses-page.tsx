import { type EnrollmentDto } from '@edtech/shared';
import { ArrowRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';

import { PATHS } from '@/app/paths';
import { CourseCover } from '@/components/course-cover';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { EnrollmentStatusBadge } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useMyEnrollments } from '@/features/enrollments/api';
import { formatDate } from '@/lib/dates';

const PAGE_SIZE = 20;

function EnrollmentCard({ enrollment }: { enrollment: EnrollmentDto }) {
  const { course, progress } = enrollment;
  return (
    <Card className="gap-0 py-0 transition-shadow hover:shadow-md">
      <div className="flex gap-4 p-5">
        <CourseCover id={course.id} title={course.title} className="size-16 shrink-0 rounded-xl" />
        <CardHeader className="min-w-0 flex-1 gap-1.5 px-0">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base leading-snug">
              <Link to={PATHS.course(course.id)} className="hover:text-primary transition-colors">
                {course.title}
              </Link>
            </CardTitle>
            <EnrollmentStatusBadge status={enrollment.status} />
          </div>
          <CardDescription className="text-xs">
            Enrolled {formatDate(enrollment.enrolledAt)}
            {enrollment.completedAt && ` · completed ${formatDate(enrollment.completedAt)}`}
          </CardDescription>
        </CardHeader>
      </div>
      <CardContent className="space-y-3 border-t px-5 py-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-muted-foreground text-sm tabular-nums">
            {progress.completedLessons} of {progress.totalLessons} lessons · {progress.percent}%
          </p>
          <Button asChild size="sm" variant="ghost" className="text-primary -mr-2">
            <Link to={PATHS.course(course.id)}>
              Continue <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        <Progress value={progress.percent} aria-label={`Progress in ${course.title}`} />
      </CardContent>
    </Card>
  );
}

export default function MyCoursesPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const enrollments = useMyEnrollments({ page, pageSize: PAGE_SIZE });

  return (
    <>
      <PageHeader title="My courses" description="Courses you are enrolled in and your progress." />
      {enrollments.isPending ? (
        <LoadingState label="Loading your courses…" />
      ) : enrollments.isError ? (
        <ErrorState error={enrollments.error} onRetry={() => void enrollments.refetch()} />
      ) : enrollments.data.items.length === 0 ? (
        <EmptyState
          title="You are not enrolled in any course yet"
          description="Find a course in the catalog and enroll to start learning."
          action={
            <Button asChild>
              <Link to={PATHS.courses}>Browse catalog</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            {enrollments.data.items.map((enrollment) => (
              <EnrollmentCard key={enrollment.id} enrollment={enrollment} />
            ))}
          </div>
          <Pagination
            page={enrollments.data.page}
            totalPages={enrollments.data.totalPages}
            total={enrollments.data.total}
            onPageChange={(next) => setParams({ page: String(next) })}
          />
        </>
      )}
    </>
  );
}
