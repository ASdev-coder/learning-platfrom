import { ACCESS, type Role } from '@edtech/shared';
import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { Outlet, type RouteObject } from 'react-router';

import { AppLayout } from '@/app/layout/app-layout';
import RouteErrorPage from '@/app/pages/route-error-page';
import { LoadingState } from '@/components/loading-state';
import { GuestOnly, HomeRedirect, RequireAuth, RequireRole } from '@/features/auth/guards';

const LoginPage = lazy(() => import('@/features/auth/login-page'));
const CoursesPage = lazy(() => import('@/features/catalog/courses-page'));
const CourseDetailsPage = lazy(() => import('@/features/catalog/course-details-page'));
const MyCoursesPage = lazy(() => import('@/features/enrollments/my-courses-page'));
const LessonPage = lazy(() => import('@/features/learning/lesson-page'));
const LiveSessionsPage = lazy(() => import('@/features/live-sessions/live-sessions-page'));
const CourseReportPage = lazy(() => import('@/features/reports/course-report-page'));
const CourseStudentsPage = lazy(() => import('@/features/roster/course-students-page'));
const CourseActivityPage = lazy(() => import('@/features/activity/course-activity-page'));
const CoursePreviewPage = lazy(() => import('@/features/course-preview/course-preview-page'));
const NotificationsPage = lazy(() => import('@/features/notifications/notifications-page'));
const ForbiddenPage = lazy(() => import('@/app/pages/forbidden-page'));
const NotFoundPage = lazy(() => import('@/app/pages/not-found-page'));

interface ProtectedPage {
  path: string;
  allowed: readonly Role[];
  Page: LazyExoticComponent<ComponentType>;
}

/** Pages from Overview 4.4 with the `ACCESS` entry of the endpoint each one loads. */
const PROTECTED_PAGES: readonly ProtectedPage[] = [
  { path: '/courses', allowed: ACCESS.courses.list, Page: CoursesPage },
  { path: '/courses/:id', allowed: ACCESS.courses.view, Page: CourseDetailsPage },
  { path: '/my-courses', allowed: ACCESS.enrollments.listMine, Page: MyCoursesPage },
  { path: '/lessons/:id', allowed: ACCESS.lessons.view, Page: LessonPage },
  { path: '/courses/:id/live', allowed: ACCESS.liveSessions.list, Page: LiveSessionsPage },
  { path: '/courses/:id/report', allowed: ACCESS.reports.view, Page: CourseReportPage },
  { path: '/courses/:id/students', allowed: ACCESS.roster.view, Page: CourseStudentsPage },
  { path: '/courses/:id/activity', allowed: ACCESS.activity.view, Page: CourseActivityPage },
  { path: '/courses/:id/preview', allowed: ACCESS.coursePreview.view, Page: CoursePreviewPage },
  { path: '/notifications', allowed: ACCESS.notifications.list, Page: NotificationsPage },
];

function SuspenseOutlet() {
  return (
    <Suspense fallback={<LoadingState className="p-8" />}>
      <Outlet />
    </Suspense>
  );
}

export const routes: RouteObject[] = [
  {
    element: <SuspenseOutlet />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <GuestOnly />,
        children: [{ path: '/login', element: <LoginPage /> }],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/', element: <HomeRedirect /> },
              ...PROTECTED_PAGES.map(({ path, allowed, Page }) => ({
                path,
                element: (
                  <RequireRole allowed={allowed}>
                    <Page />
                  </RequireRole>
                ),
              })),
              { path: '/403', element: <ForbiddenPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
];
