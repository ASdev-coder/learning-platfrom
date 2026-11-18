import { Home, SearchX } from 'lucide-react';
import { Link } from 'react-router';

import { homePathFor, PATHS } from '@/app/paths';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/stores/auth-store';

export default function NotFoundPage() {
  const user = useCurrentUser();
  return (
    <div className="flex min-h-[60svh] flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <div className="bg-accent text-accent-foreground flex size-16 items-center justify-center rounded-full">
        <SearchX className="size-7" aria-hidden />
      </div>
      <p className="text-primary/20 text-8xl font-bold tracking-tighter tabular-nums" aria-hidden>
        404
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground max-w-md">The page you are looking for does not exist.</p>
      <Button asChild size="lg" className="mt-2">
        <Link to={user ? homePathFor(user.role) : PATHS.login}>
          <Home aria-hidden /> Go home
        </Link>
      </Button>
    </div>
  );
}
