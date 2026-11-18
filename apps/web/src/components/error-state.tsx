import { AlertTriangle, RotateCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { isApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  error?: unknown;
  title?: string;
  /** Shows a "Try again" button (e.g. `refetch` of the failed query). */
  onRetry?: () => void;
  className?: string;
}

function describe(error: unknown): string {
  if (isApiError(error)) {
    if (error.statusCode === 404) return 'It does not exist or you do not have access to it.';
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

export function ErrorState({ error, title, onRetry, className }: ErrorStateProps) {
  const notFound = isApiError(error) && error.statusCode === 404;
  return (
    <div
      role="alert"
      className={cn(
        'bg-card/60 flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center',
        className,
      )}
    >
      <div className="bg-destructive/10 text-destructive mb-1 flex size-14 items-center justify-center rounded-full">
        <AlertTriangle className="size-6" aria-hidden />
      </div>
      <h2 className="text-lg font-semibold">
        {title ?? (notFound ? 'Not found' : 'Could not load data')}
      </h2>
      <p className="text-muted-foreground max-w-md text-sm">{describe(error)}</p>
      {onRetry && !notFound && (
        <Button variant="outline" className="mt-2" onClick={onRetry}>
          <RotateCw aria-hidden /> Try again
        </Button>
      )}
    </div>
  );
}
