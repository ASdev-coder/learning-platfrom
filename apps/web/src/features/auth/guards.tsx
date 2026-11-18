import { canAccess, type Role } from '@edtech/shared';
import { type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { homePathFor, PATHS } from '@/app/paths';
import { useCurrentUser } from '@/stores/auth-store';

/** Signed-in users only; guests (or a cleared session) go to `/login`. */
export function RequireAuth() {
  const user = useCurrentUser();
  const location = useLocation();
  if (!user) return <Navigate to={PATHS.login} replace state={{ from: location }} />;
  return <Outlet />;
}

/** Guests only: a signed-in user is sent to the start page of the role. */
export function GuestOnly() {
  const user = useCurrentUser();
  if (user) return <Navigate to={homePathFor(user.role)} replace />;
  return <Outlet />;
}

interface RequireRoleProps {
  /** Roles from `ACCESS`, e.g. `ACCESS.reports.view`. */
  allowed: readonly Role[];
  children: ReactNode;
}

/**
 * Renders the page only for allowed roles, otherwise redirects to `/403` before the page
 * mounts, so no request that would return 403 is ever sent.
 */
export function RequireRole({ allowed, children }: RequireRoleProps) {
  const user = useCurrentUser();
  if (!canAccess(user?.role, allowed)) return <Navigate to={PATHS.forbidden} replace />;
  return <>{children}</>;
}

/** `/` -> start page of the role. */
export function HomeRedirect() {
  const user = useCurrentUser();
  return <Navigate to={user ? homePathFor(user.role) : PATHS.login} replace />;
}
