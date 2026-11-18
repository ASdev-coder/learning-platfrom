import { Home, ShieldX } from 'lucide-react';
import { Link } from 'react-router';

import { homePathFor, PATHS } from '@/app/paths';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/stores/auth-store';

export default function ForbiddenPage() {
  const user = useCurrentUser();
  return (
    <div className="flex min-h-[60svh] flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <div className="bg-destructive/10 text-destructive flex size-16 items-center justify-center rounded-full">
        <ShieldX className="size-7" aria-hidden />
      </div>
      <p className="text-primary/20 text-8xl font-bold tracking-tighter tabular-nums" aria-hidden>
        403
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">Access denied</h1>
      <p className="text-muted-foreground max-w-md">
        You do not have permission to view this page.
      </p>
      <Button asChild size="lg" className="mt-2">
        <Link to={user ? homePathFor(user.role) : PATHS.login}>
          <Home aria-hidden /> Go home
        </Link>
      </Button>
    </div>
  );
}
