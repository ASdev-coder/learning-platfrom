import { CourseStatus, type CourseDto } from '@edtech/shared';
import { BookOpen, Layers, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { PATHS } from '@/app/paths';
import { CourseCover } from '@/components/course-cover';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { CourseStatusBadge } from '@/components/status-badges';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useCourses } from '@/features/catalog/api';
import { getCatalogCapabilities } from '@/features/catalog/course-capabilities';
import { useCurrentUser } from '@/stores/auth-store';

const PAGE_SIZE = 12;
const STATUSES = Object.values(CourseStatus);

function isCourseStatus(value: string | null): value is CourseStatus {
  return value !== null && (STATUSES as string[]).includes(value);
}

function CourseCard({ course }: { course: CourseDto }) {
  return (
    <Card className="group relative gap-0 overflow-hidden py-0 transition-all duration-200 focus-within:-translate-y-0.5 focus-within:shadow-md hover:-translate-y-0.5 hover:shadow-md">
      <CourseCover id={course.id} title={course.title} className="h-32" />
      <CardHeader className="gap-2 pt-5">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-base leading-snug">
            <Link
              to={PATHS.course(course.id)}
              className="group-hover:text-primary outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
            >
              {course.title}
            </Link>
          </CardTitle>
          <CourseStatusBadge status={course.status} />
        </div>
        <CardDescription>{course.instructor.fullName}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4 pt-3 pb-5">
        <p className="text-muted-foreground line-clamp-2 flex-1 text-sm">{course.description}</p>
        <div className="text-muted-foreground flex items-center gap-4 border-t pt-4 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="size-3.5" aria-hidden />
            {course.moduleCount} modules
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="size-3.5" aria-hidden />
            {course.lessonCount} lessons
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function CoursesPage() {
  const user = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const statusParam = params.get('status');
  const page = Math.max(1, Number(params.get('page')) || 1);
  const { canFilterStatus } = getCatalogCapabilities(user);
  const status = canFilterStatus && isCourseStatus(statusParam) ? statusParam : undefined;

  const [search, setSearch] = useState(q);

  const updateParams = (next: Record<string, string | undefined>) => {
    setParams(
      (prev) => {
        const merged = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(next)) {
          if (value) merged.set(key, value);
          else merged.delete(key);
        }
        return merged;
      },
      { replace: true },
    );
  };

  // Debounced search -> URL (`q`), resetting to the first page.
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(
      () => updateParams({ q: search.trim() || undefined, page: undefined }),
      300,
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, q]);

  const courses = useCourses({ q: q || undefined, status, page, pageSize: PAGE_SIZE });

  return (
    <>
      <PageHeader title="Course catalog" description="Browse the courses available to you." />
      <div className="bg-card mb-8 flex flex-col gap-3 rounded-2xl border p-3 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            type="search"
            placeholder="Search courses…"
            aria-label="Search courses"
            className="bg-background pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {canFilterStatus && (
          <select
            aria-label="Status"
            className="border-input bg-background dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-10 rounded-lg border px-3 text-sm capitalize shadow-xs outline-none focus-visible:ring-[3px] sm:w-44"
            value={status ?? ''}
            onChange={(e) => updateParams({ status: e.target.value || undefined, page: undefined })}
          >
            <option value="">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value} className="capitalize">
                {value}
              </option>
            ))}
          </select>
        )}
      </div>

      {courses.isPending ? (
        <LoadingState rows={6} label="Loading courses…" />
      ) : courses.isError ? (
        <ErrorState error={courses.error} onRetry={() => void courses.refetch()} />
      ) : courses.data.items.length === 0 ? (
        <EmptyState
          title="No courses found"
          description={q || status ? 'Try a different search or filter.' : undefined}
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {courses.data.items.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
          <Pagination
            page={courses.data.page}
            totalPages={courses.data.totalPages}
            total={courses.data.total}
            onPageChange={(next) => updateParams({ page: String(next) })}
          />
        </>
      )}
    </>
  );
}
