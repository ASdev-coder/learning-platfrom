import { ArrowLeft, CheckCircle2, Globe, TrendingUp, UserRound, Users } from 'lucide-react';
import { Link, useParams } from 'react-router';

import { PATHS } from '@/app/paths';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { ProgressRing } from '@/components/progress-ring';
import { LiveSessionStatusBadge } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCourseReport } from '@/features/reports/api';
import { formatDateTimeRange, getTimeZone } from '@/lib/dates';
import { formatPercent } from '@/lib/format';

interface MetricProps {
  label: string;
  value: string;
  hint?: string;
  icon: typeof Users;
}

function Metric({ label, value, hint, icon: Icon }: MetricProps) {
  return (
    <Card className="py-5">
      <CardContent className="flex items-start gap-4 px-5">
        <span className="bg-accent text-accent-foreground flex size-11 shrink-0 items-center justify-center rounded-xl">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="text-muted-foreground text-sm">{label}</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
          {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function CourseReportPage() {
  const { id = '' } = useParams();
  const report = useCourseReport(id);

  if (report.isPending) return <LoadingState label="Loading report…" />;
  if (report.isError) {
    return <ErrorState error={report.error} onRetry={() => void report.refetch()} />;
  }

  const data = report.data;
  const completionRate = data.enrolledCount > 0 ? data.completedCount / data.enrolledCount : 0;

  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            to={PATHS.course(id)}
            className="hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {data.courseTitle}
          </Link>
        }
        title="Course report"
        description="Enrollment, progress and live session attendance."
        actions={
          <Button variant="outline" asChild>
            <Link to={PATHS.students(id)}>
              <UserRound /> Students
            </Link>
          </Button>
        }
      />

      <div className="mb-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Users} label="Enrolled students" value={String(data.enrolledCount)} />
        <Metric
          icon={CheckCircle2}
          label="Completed"
          value={String(data.completedCount)}
          hint={`${formatPercent(completionRate)} of enrolled`}
        />
        <Metric
          icon={TrendingUp}
          label="Average progress"
          value={formatPercent(data.averageProgress)}
        />
        <Card className="py-5">
          <CardContent className="flex items-center gap-4 px-5">
            <ProgressRing
              role="img"
              value={Math.round(completionRate * 100)}
              label="Completion rate"
              size={76}
              strokeWidth={8}
            />
            <div className="space-y-1">
              <p className="text-muted-foreground text-sm">Completion rate</p>
              <p className="text-muted-foreground text-xs">Completed out of enrolled</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="text-xl font-semibold tracking-tight">Live session attendance</h2>
        <p className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
          <Globe className="size-4" aria-hidden />
          Times are shown in your time zone ({getTimeZone()}).
        </p>
      </div>
      {data.liveSessions.length === 0 ? (
        <EmptyState title="No live sessions" />
      ) : (
        <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Session</TableHead>
                <TableHead>When</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Attendees</TableHead>
                <TableHead className="w-56">Attendance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.liveSessions.map((session) => (
                <TableRow key={session.sessionId}>
                  <TableCell className="font-medium">{session.title}</TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {formatDateTimeRange(session.startsAt, session.endsAt)}
                  </TableCell>
                  <TableCell>
                    <LiveSessionStatusBadge status={session.status} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{session.attendeeCount}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Progress
                        value={Math.round(session.attendanceRate * 100)}
                        aria-label={`Attendance of ${session.title}`}
                      />
                      <span className="w-10 text-right text-xs tabular-nums">
                        {formatPercent(session.attendanceRate)}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
