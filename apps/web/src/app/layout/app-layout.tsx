import { canAccess } from '@edtech/shared';
import { GraduationCap, Menu, X } from 'lucide-react';
import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';

import { UserMenu } from '@/app/layout/user-menu';
import { NAV_ITEMS } from '@/app/navigation';
import { homePathFor } from '@/app/paths';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/api';
import { cn } from '@/lib/utils';
import { useCurrentUser } from '@/stores/auth-store';
import { useUiStore } from '@/stores/ui-store';

function Brand() {
  const user = useCurrentUser();
  return (
    <Link
      to={user ? homePathFor(user.role) : '/'}
      className="flex items-center gap-2.5 font-semibold tracking-tight"
    >
      <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg shadow-sm">
        <GraduationCap className="size-4.5" aria-hidden />
      </span>
      Learning platform
    </Link>
  );
}

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const user = useCurrentUser();
  const items = NAV_ITEMS.filter((item) => canAccess(user?.role, item.allowed));
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {items.map(({ to, label, icon: Icon, badge: Badge }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-sidebar-accent text-accent-foreground'
                : 'text-sidebar-foreground hover:bg-muted hover:text-foreground',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={cn(
                  'size-4.5',
                  isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                )}
                aria-hidden
              />
              {label}
              {Badge && <Badge />}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

/** Shell for signed-in pages: sidebar with role-based navigation, lazy page outlet. */
export function AppLayout() {
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const location = useLocation();
  // Validates a persisted session once (401 -> refresh -> back to login on failure).
  useMe();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, setSidebarOpen]);

  return (
    <div className="min-h-svh md:pl-60">
      <header className="bg-background/85 sticky top-0 z-30 flex h-14 items-center gap-3 border-b px-4 backdrop-blur md:hidden">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={sidebarOpen}
        >
          {sidebarOpen ? <X /> : <Menu />}
        </Button>
        <Brand />
      </header>

      {sidebarOpen && (
        <div
          className="animate-in fade-in-0 fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          'bg-sidebar fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r px-3 py-5 transition-[translate,visibility] duration-200',
          sidebarOpen
            ? 'visible translate-x-0 shadow-xl'
            : 'invisible -translate-x-full md:visible md:translate-x-0',
        )}
      >
        <div className="mb-8 px-2">
          <Brand />
        </div>
        <Navigation onNavigate={() => setSidebarOpen(false)} />
        <div className="mt-auto border-t pt-4">
          <UserMenu />
        </div>
      </aside>

      <main className="mx-auto w-full max-w-7xl min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <Suspense fallback={<LoadingState />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
