import { type CourseStudentSort } from '@edtech/shared';
import { ArrowLeft, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';

import { PATHS } from '@/app/paths';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { EnrollmentStatusBadge } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCourseStudents } from '@/features/roster/api';
import { LessonStrip } from '@/features/roster/lesson-strip';
import { formatPercent } from '@/lib/format';

const PAGE_SIZE = 50;

const SORT_OPTIONS: { value: CourseStudentSort; label: string }[] = [
  { value: 'progress', label: 'Lowest progress first' },
  { value: '-progress', label: 'Highest progress first' },
  { value: 'fullName', label: 'Name A–Z' },
  { value: '-fullName', label: 'Name Z–A' },
  { value: '-enrolledAt', label: 'Recently enrolled' },
  { value: 'enrolledAt', label: 'First enrolled' },
];

export default function CourseStudentsPage() {
  const { id = '' } = useParams();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<CourseStudentSort>('progress');
  const [page, setPage] = useState(1);

  const q = search.trim();
  const students = useCourseStudents(id, {
    q: q || undefined,
    sort,
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            to={PATHS.report(id)}
            className="hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Course report
          </Link>
        }
        title="Students"
        description="Progress of every enrolled student, lesson by lesson."
      />

      <div className="bg-card mb-6 flex flex-col gap-3 rounded-2xl border p-3 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            type="search"
            placeholder="Search by name or email…"
            aria-label="Search students"
            className="bg-background pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          aria-label="Sort"
          className="border-input bg-background dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-10 rounded-lg border px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] sm:w-56"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as CourseStudentSort);
            setPage(1);
          }}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {students.isPending ? (
        <LoadingState label="Loading students…" />
      ) : students.isError ? (
        <ErrorState error={students.error} onRetry={() => void students.refetch()} />
      ) : students.data.items.length === 0 ? (
        <EmptyState
          title="No students found"
          description={q ? 'Try a different search.' : undefined}
        />
      ) : (
        <>
          <div className="bg-card overflow-x-auto rounded-2xl border shadow-sm">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-48">Progress</TableHead>
                  <TableHead>Lessons</TableHead>
                  <TableHead className="text-right">Live sessions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.data.items.map((student) => (
                  <TableRow key={student.userId}>
                    <TableCell>
                      <p className="font-medium">{student.fullName}</p>
                      <p className="text-muted-foreground text-xs">{student.email}</p>
                    </TableCell>
                    <TableCell>
                      <EnrollmentStatusBadge status={student.status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Progress
                          value={student.progress.percent}
                          aria-label={`Progress of ${student.fullName}`}
                        />
                        <span className="w-10 text-right text-xs tabular-nums">
                          {formatPercent(student.progress.ratio)}
                        </span>
                      </div>
                      <p className="text-muted-foreground mt-1 text-xs tabular-nums">
                        {student.progress.completedLessons} of {student.progress.totalLessons}{' '}
                        lessons
                      </p>
                    </TableCell>
                    <TableCell>
                      <LessonStrip lessons={student.lessons} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {student.attendedSessions}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {students.data.totalPages > 1 && (
            <nav
              aria-label="Students pages"
              className="mt-6 flex items-center justify-between gap-4 text-sm"
            >
              <span className="text-muted-foreground">
                Page {students.data.page} of {students.data.totalPages} · {students.data.total}{' '}
                students
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft /> Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= students.data.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next <ChevronRight />
                </Button>
              </div>
            </nav>
          )}
        </>
      )}
    </>
  );
}
